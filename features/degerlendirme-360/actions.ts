"use server";

import { oturumuOku } from "@/lib/oturum";

import { degerlendirme360Bagimliliklari } from "./depo";
import { degerlendirmeyiOku, type OkumaSonucu } from "./okuma";

/**
 * "Yenile" düğmesinin Server Action'ı. Rol ve izin kontrolü degerlendirmeyiOku
 * içinde; istek ekran açılmadan da gönderilebilir. Sonuç önbelleğe alınmaz:
 * kişi düzeyi veri içerir ve yayından sonra değişen sonuç hemen görünmeli.
 */
export async function degerlendirmeyiYenile(): Promise<OkumaSonucu> {
  return degerlendirmeyiOku({
    oturum: await oturumuOku(),
    ...degerlendirme360Bagimliliklari,
  });
}
