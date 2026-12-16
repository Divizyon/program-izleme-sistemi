import { geriyiEkle } from "@/lib/geri-adresi";
import {
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";

import type { OzetKartKodu, UstBilgiGirdisi } from "./ozet";

// Özetten ayrıntıya geçiş (E8-T10 · IZL-US8.3.1, 1. aşama: özet tarafı)
//
// Kartın gideceği ekran ve adres tek yerde. PO kararı (Ayşegül, 16 Aralık):
// karta tıklanınca ayrıntı ekranı "tüm ekipler" ve özetin dönem aralığıyla
// açılır; özete ekip satırı eklenmez. Kural: docs/kurallar/direktorluk-ozeti.md.
//
// - Tüm ekipler: ekip parametresi yok.
// - Dönem aralığı: özetin program kapsamı (kapsam.baslangic – kapsam.bitis).
//   Aktif program yoksa ya da okunamadıysa tarih eklenmez; ekran kendi
//   varsayılanıyla (Tüm Program) açılır.
// - Parametre adları lib/ortak-filtre.ts'ten gelir, burada elle yazılmaz.
// - Her bağlantı `?geri=/ozet` taşır; ayrıntı ekranı "Özete dön" gösterir
//   (lib/geri-adresi.ts). Özetin adreste durumu olmadığı için /ozet her zaman
//   aynı haliyle açılır.
// - Filtreyi adresten okuyan ekranlar `FILTRELI` listesindedir. Diğerlerine
//   (Üretim, Gelişim, Ürün hedefi) şimdilik parametre eklenmez: ekranların
//   adresten okuması TL cevabına bağlı. O ekranlar okumaya başlayınca kodu
//   değiştirmek gerekmez; kod buraya eklenir.

/** Ayrıntı ekranı: kartın başlığındaki ad, bağlantının erişilebilir adı. */
export const AYRINTI_BAGLANTILARI: Readonly<
  Record<OzetKartKodu, { adres: string; ad: string }>
> = {
  katilim: { adres: "/katilim", ad: "Katılım ayrıntısı" },
  destek: { adres: "/katilim/gunluk", ad: "Destek ayrıntısı" },
  // Üretim kartı bugünü kapsayan sprintleri sayar; /program/ozet de varsayılanı
  // bugün olduğu için sayı birebir aynı çıkar (TL Selçuk, 17 Aralık). Üretim
  // oranının tanımı (E8-T02, #255) PO'da; değişirse yalnız bu satır değişir.
  uretim: { adres: "/program/ozet", ad: "Üretim ayrıntısı" },
  gelisim: { adres: "/degerlendirme", ad: "Gelişim ayrıntısı" },
  urun_hedefi: { adres: "/program/urun-hedefi", ad: "Ürün hedefi ayrıntısı" },
};

/** Ortak filtreyi adresten okuyan ekranlara giden kartlar (tarih taşır). */
export const FILTRELI: ReadonlySet<OzetKartKodu> = new Set<OzetKartKodu>([
  "katilim",
  "destek",
]);

/** Özetin dönem aralığına göre ortak filtre; dönem yoksa varsayılan. */
export function ozetFiltresi(girdi: UstBilgiGirdisi): OrtakFiltre {
  if (girdi.durum !== "tamam" || girdi.kapsam === null) {
    return ORTAK_FILTRE_VARSAYILAN;
  }
  const { baslangic, bitis } = girdi.kapsam;
  return {
    ...ORTAK_FILTRE_VARSAYILAN,
    tarih: { tur: "aralik", baslangic, bitis },
  };
}

/** Ayrıntı ekranından dönülecek adres. */
export const OZET_ADRESI = "/ozet";

/** Kartın ayrıntı adresi: yol, (varsa) filtre sorgusu ve geri adresi. */
export function ayrintiAdresi(
  kod: OzetKartKodu,
  girdi: UstBilgiGirdisi,
): string {
  const { adres } = AYRINTI_BAGLANTILARI[kod];
  const sorgu = FILTRELI.has(kod)
    ? ortakFiltreSorgusu(ozetFiltresi(girdi))
    : "";
  return geriyiEkle(sorgu === "" ? adres : `${adres}?${sorgu}`, OZET_ADRESI);
}
