"use server";

import { oturumuOku } from "@/lib/oturum";

import { degerlendirme360Bagimliliklari } from "./depo";
import { degerlendirmeyiOku, type YenilemeSonucu } from "./okuma";

/**
 * "Yenile" düğmesinin Server Action'ı. Rol ve izin kontrolü degerlendirmeyiOku
 * içinde; istek ekran açılmadan da gönderilebilir. Sonuç önbelleğe alınmaz:
 * kişi düzeyi veri içerir ve yayından sonra değişen sonuç hemen görünmeli.
 * İşaretleme girdisi (yetkinlik kimlikleri) istemciye gönderilmez.
 */
export async function degerlendirmeyiYenile(): Promise<YenilemeSonucu> {
  const sonuc = await degerlendirmeyiOku({
    oturum: await oturumuOku(),
    ...degerlendirme360Bagimliliklari,
  });
  return sonuc.durum === 200
    ? { durum: 200, veri: sonuc.veri }
    : { durum: sonuc.durum };
}
