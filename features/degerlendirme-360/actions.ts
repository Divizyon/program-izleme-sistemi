"use server";

import { oturumuOku } from "@/lib/oturum";
import { degerlendirme360Bagimliliklari } from "@/lib/supabase/degerlendirme-360-deposu";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

import { acikUcluCevaplariGetir, type AcikUcluSonucu } from "./acik-uclu";
import { acikUcluSatirlariniOku } from "./depo";
import {
  degerlendirmeyiOku,
  type YenilemeSonucu,
} from "@/lib/degerlendirme-360/okuma";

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

/**
 * E5-T11: "Açık uçlu soruları göster". Rol, kişi düzeyi izni ve erişim kaydı
 * acikUcluCevaplariGetir'de; cevaplar yalnız bu istekle istemciye gider.
 */
export async function acikUcluCevaplariGoster(
  kisiId: string,
  iterasyonId: number,
): Promise<AcikUcluSonucu> {
  return acikUcluCevaplariGetir({
    oturum: await oturumuOku(),
    kisiId,
    iterasyonId,
    izinler: degerlendirme360Bagimliliklari.izinler,
    erisimKaydiEkle: (k) => erisimKaydiDeposu.ekle(k),
    oku: acikUcluSatirlariniOku,
  });
}
