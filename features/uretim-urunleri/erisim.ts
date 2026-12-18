import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

// Üretim görünümü ürün listesi (E4-T04) yalnızca Direktörlük (`direktor`)
// girişiyle açılır; rolü olmayan hesap 403, oturumu olmayan 401 alır. Karar
// lib/yetki.ts'ten gelir.

export function uretimUrunleriErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.uretim_urunleri.adres);
}

/**
 * Ürün detayı (E4-T06) de yalnızca Direktörlük'e açıktır. E4-T09'dan beri
 * detay ekip üyelerini gösterir; erişim kaydı listeyle aynı yoldan yazılır.
 */
export function urunDetayiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.urun_detayi.adres);
}

/** participant_access_log.screen değeri; EKRANLAR'daki anahtarla aynı. */
export const URETIM_EKRANI = "uretim_urunleri" as const;

/**
 * Ürün listesi ekip üyelerinin adlarını gösterir; ekran bireyseldir (Kural 5:
 * kişisel veriye her erişim kayda geçer). Veri gösterilmeden önce, ekrana
 * giden her eşleşmiş üye için bir erişim kaydı yazılır. "Eşleşmedi" olan üye
 * (ortak listede yok) için kayıt yazılmaz. Kayıtların hepsi tek istekle
 * yazılır; yazılamazsa false döner ve ekran veriyi göstermez.
 */
export async function erisimKaydiYaz(girdi: {
  kullaniciId: string;
  katilimcilar: readonly string[];
  depo: TopluErisimKaydiDeposu;
  zaman: Date;
}): Promise<boolean> {
  const kayitlar: ErisimKaydi[] = [...new Set(girdi.katilimcilar)].map(
    (katilimciId) => ({
      kullaniciId: girdi.kullaniciId,
      katilimciId,
      ekran: URETIM_EKRANI,
      zaman: girdi.zaman,
    }),
  );
  if (kayitlar.length === 0) return true;
  try {
    await girdi.depo.ekleHepsi(kayitlar);
    return true;
  } catch (hata) {
    console.error(hata);
    return false;
  }
}
