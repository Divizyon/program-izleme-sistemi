import "server-only";

import type { Json } from "@/lib/database.types";
import type { LumaKayitSatiri, LumaOkumaBagimliliklari } from "@/lib/luma";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";

// Luma kayıtlarının veritabanı işleri · E10-T06.
//
// izleme.luma_events ve izleme.luma_registrations istemciye kapalıdır (yalnız
// service_role, K4); rol çağıran tarafta kontrol edilir (etkinlikVerisiniOku
// ve Luma aktarımı). Okuma yalnız onaylı (approved) kayıtları ve ekranın
// kullandığı alanları alır; e-posta okunmaz (eşleşme aktarımda yapılır).

const izleme = () => servisIstemcisi().schema("izleme");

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
