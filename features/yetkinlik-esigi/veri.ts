import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { esikListesi, type EsikSatirGorunumu } from "@/lib/yetkinlik-esigi";
import { yetkinlikEsikleriniOku } from "@/lib/yetkinlik-esigi-oku";

import { yetkinlikleriOku } from "./depo";

// Eşik ekranının verisi (E5-T06).
//   - Yetkinlikler: 360 sonuçlarındaki yetkinlikler (pizle_360_v1: competency_id,
//     competency_name; depo.ts). Görünüm yalnızca service_role'e açık; okumadan önce
//     kişinin izni oturumla kontrol edilir (ortak.has_permission, 360 sonuç
//     okuma izni). Kişi düzeyinde kolon seçilmez.
//   - Eşikler: izleme.competency_thresholds, kullanıcının oturumuyla (RLS).
// Çağırmadan önce rol ekran erişimiyle (erisim.ts) kontrol edilmiş olmalı.

/** 360 sonuç okuma izni (divizyon-veri 20261211000200). */
const SONUC_IZNI = "degerlendirme_sonuc";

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
