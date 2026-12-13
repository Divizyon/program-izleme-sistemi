import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  esikListesi,
  type EsikSatirGorunumu,
  type Yetkinlik,
} from "@/lib/yetkinlik-esigi";
import { yetkinlikEsikleriniOku } from "@/lib/yetkinlik-esigi-oku";

// Eşik ekranının verisi (E5-T06).
//   - Yetkinlikler: 360 sonuçlarındaki yetkinlikler (pizle_360_v1: competency_id,
//     competency_name). Görünüm yalnızca service_role'e açık; okumadan önce
//     kişinin izni oturumla kontrol edilir (ortak.has_permission, 360 sonuç
//     okuma izni). Kişi düzeyinde kolon seçilmez.
//   - Eşikler: izleme.competency_thresholds, kullanıcının oturumuyla (RLS).
// Çağırmadan önce rol ekran erişimiyle (erisim.ts) kontrol edilmiş olmalı.

/** 360 sonuç okuma izni (divizyon-veri 20261211000200). */
const SONUC_IZNI = "degerlendirme_sonuc";

const yetkinlikSatiri = z.object({
  competency_id: z.string(),
  competency_name: z.string(),
});

export type EsikEkraniVerisi =
  | { durum: "tamam"; satirlar: EsikSatirGorunumu[] }
  | { durum: "izin_yok" }
  | { durum: "hata" };

async function izinVar(): Promise<boolean> {
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("ortak")
    .rpc("has_permission", {
      p_app: "izleme",
      p_resource: SONUC_IZNI,
      p_action: "read",
    });
  if (error) throw new Error(`İzin okunamadı: ${error.message}`);
  return data === true;
}

async function yetkinlikleriOku(): Promise<Yetkinlik[]> {
  // deg360 şeması database.types.ts'te yok (görünümler yalnızca service_role'e
  // açık); satırlar Zod ile doğrulanır.
  const { data, error } = await (servisIstemcisi() as unknown as SupabaseClient)
    .schema("deg360")
    .from("pizle_360_v1")
    .select("competency_id, competency_name");
  if (error) throw new Error(`Yetkinlikler okunamadı: ${error.message}`);
  const harita = new Map<string, string>();
  for (const ham of data ?? []) {
    const s = yetkinlikSatiri.safeParse(ham);
    if (s.success) harita.set(s.data.competency_id, s.data.competency_name);
  }
  return [...harita].map(([id, ad]) => ({ id, ad }));
}

export async function esikEkraniniOku(): Promise<EsikEkraniVerisi> {
  try {
    if (!(await izinVar())) return { durum: "izin_yok" };
    const [yetkinlikler, esikler] = await Promise.all([
      yetkinlikleriOku(),
      yetkinlikEsikleriniOku(),
    ]);
    return { durum: "tamam", satirlar: esikListesi(yetkinlikler, esikler) };
  } catch (e) {
    console.error("[yetkinlik-esigi] okuma hatası", {
      mesaj: e instanceof Error ? e.message : String(e),
    });
    return { durum: "hata" };
  }
}
