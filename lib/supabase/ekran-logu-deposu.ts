import "server-only";

import type { Json } from "@/lib/database.types";
import type { OkumaSonucu } from "@/lib/okuma-logu";
import { servisIstemcisi } from "@/lib/supabase/servis";

/** Başarılı okuma kaynak başına en çok bu aralıkla yazılır. */
export const BASARI_ARALIGI_MS = 5 * 60_000;

// Bu sunucu örneğinin kaynak başına son başarılı satırı; örnekler paylaşmaz.
const sonBasari = new Map<string, number>();

interface EkranLogu {
  baslangic: Date;
  bitis: Date;
  sonuc: OkumaSonucu;
  islenen: number;
  reddedilen: number;
  hatalar: readonly unknown[];
}

/**
 * Ekran okumasının import_log satırı (mode = screen). Kısmi ve başarısız
 * okuma her zaman yazılır; başarılı okuma 5 dakikada bir (DevOps isteği,
 * 22 Aralık: her sayfa açılışı 1–3 satır yazıyordu). Hatadan sonraki ilk
 * başarı beklemeden yazılır ki kaynak durumu düzelsin.
 */
export async function ekranLogunuYaz(
  kaynak: string,
  log: EkranLogu,
): Promise<void> {
  if (log.sonuc === "success") {
    const son = sonBasari.get(kaynak);
    if (son !== undefined && log.bitis.getTime() - son < BASARI_ARALIGI_MS)
      return;
    sonBasari.set(kaynak, log.bitis.getTime());
  } else {
    sonBasari.delete(kaynak);
  }
  const { error } = await servisIstemcisi()
    .schema("izleme")
    .from("import_log")
    .insert({
      source: kaynak,
      // Ekran açılışı ve Yenile (divizyon-veri 20261211000200).
      mode: "screen",
      started_at: log.baslangic.toISOString(),
      finished_at: log.bitis.toISOString(),
      result: log.sonuc,
      processed: log.islenen,
      rejected: log.reddedilen,
      errors: log.hatalar as unknown as NonNullable<Json>,
    });
  if (error) {
    sonBasari.delete(kaynak);
    throw new Error(`Aktarım log'u yazılamadı: ${error.message}`);
  }
}
