import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";

import type { Json } from "@/lib/database.types";
import {
  lumaEtkinlikKayitlari,
  lumaHatasiniKaydet,
  type LumaKayitlari,
  type LumaKayitSatiri,
  type LumaOkumaBagimliliklari,
  type LumaSayiSonucu,
} from "@/lib/luma";
import { LUMA_ETIKETI, OZET_ONBELLEGI } from "@/lib/ozet-onbellegi";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";

// Luma kayıtlarının veritabanı işleri · E10-T06.
//
// izleme.luma_events ve izleme.luma_registrations istemciye kapalıdır (yalnız
// service_role, K4); rol çağıran tarafta kontrol edilir (etkinlikVerisiniOku
// ve Luma aktarımı). Liste ekranları yalnız etkinlik başına sayıyı, ad
// listeleri yalnız açılan etkinliğin kayıtlarını okur (izleme.luma_etkinlik_*);
// e-posta okunmaz (eşleşme aktarımda yapılır).

const izleme = () => servisIstemcisi().schema("izleme");

/** izleme.luma_etkinlik_* database.types.ts'te yok; sonuçlar Zod ile doğrulanır. */
async function ozet(
  ad: string,
  argumanlar: Record<string, unknown> = {},
): Promise<unknown> {
  const { data, error } = await (servisIstemcisi() as unknown as SupabaseClient)
    .schema("izleme")
    .rpc(ad, argumanlar);
  if (error) throw new Error(`izleme.${ad} okunamadı: ${error.message}`);
  return data;
}

const sayilarSemasi = z.array(
  z.object({ event_id: z.number(), kayit: z.number().int().nonnegative() }),
);

async function sayilar() {
  "use cache: remote";
  cacheLife(OZET_ONBELLEGI);
  cacheTag(LUMA_ETIKETI);
  return sayilarSemasi.parse(await ozet("luma_etkinlik_sayilari"));
}

/** Etkinlik başına onaylı Luma kaydı sayısı. */
export async function lumaSayilariniOku(): Promise<LumaSayiSonucu> {
  try {
    const satirlar = await sayilar();
    return {
      durum: "tamam",
      sayilar: new Map(satirlar.map((s) => [String(s.event_id), s.kayit])),
    };
  } catch (hata) {
    lumaHatasiniKaydet("sayilar", hata);
    return { durum: "hata" };
  }
}

/** Tek etkinliğin kayıtları (kişi düzeyi; ad listeleri). Bağlantı yoksa null, okunamazsa "hata". */
export async function lumaEtkinlikKayitlariniOku(
  etkinlikId: string,
): Promise<LumaKayitlari | null | "hata"> {
  try {
    return lumaEtkinlikKayitlari(
      await ozet("luma_etkinlik_kayitlari", { p_etkinlik: Number(etkinlikId) }),
    );
  } catch (hata) {
    lumaHatasiniKaydet("etkinlik kayıtları", hata);
    return "hata";
  }
}

/** @deprecated 22 Aralık: ham satır okur (izleme.luma_*'ın yerine geçtiği okuma). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta. */
export const lumaOkumaBagimliliklari: LumaOkumaBagimliliklari = {
  async baglantilariOku() {
    const { data, error } = await izleme()
      .from("luma_events")
      .select("luma_event_id, event_id");
    if (error) throw new Error(`Luma bağlantıları okunamadı: ${error.message}`);
    return data;
  },
  async kayitlariOku() {
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      izleme()
        .from("luma_registrations")
        .select(
          "luma_event_id, guest_id, name, first_name, last_name, approval_status, user_id",
        )
        .eq("approval_status", "approved")
        .order("luma_event_id")
        .order("guest_id")
        .range(bas, son),
    );
    if (hata) throw new Error(`Luma kayıtları okunamadı: ${hata.message}`);
    return satirlar;
  },
};

/** izleme.import_luma_registrations'a giden aktarım. */
export interface LumaAktarimi {
  etkinlikId: number;
  /** Dosya geçersizse null: yalnız failed satırı yazılır. */
  lumaEtkinlikId: string | null;
  satirlar: readonly LumaKayitSatiri[];
  reddedilen: number;
  hatalar: readonly Record<string, string | number>[];
}

/** Aktarımı tek işlemde yapar; dönen JSON'u çağıran doğrular. */
export async function lumaAktarimiYap(a: LumaAktarimi): Promise<unknown> {
  const { data, error } = await izleme().rpc("import_luma_registrations", {
    p_event_id: a.etkinlikId,
    p_luma_event_id: a.lumaEtkinlikId,
    p_rows: a.satirlar as unknown as Json,
    p_rejected: a.reddedilen,
    p_errors: a.hatalar as unknown as Json,
  });
  if (error) {
    // Anahtar ya da kişisel veri yazılmaz.
    console.error("[luma] aktarım hatası", {
      kod: error.code,
      mesaj: error.message,
    });
    throw new Error(error.message);
  }
  return data;
}
