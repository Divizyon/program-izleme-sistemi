import type { OkunanUyari, UyariOkumaSonucu } from "@/lib/uyari-kayit";
import { kararAlindiMi } from "@/lib/uyari-karar";

// Kontrol listesi · E6-T06 (F6.2 AC-04, AC-05). Ayrı kayıt yok: liste Epic 7'nin
// açık "İlerleme yok" uyarılarıdır, "Kontrol edildi" Epic 7'nin karar notudur
// (Sıla Ergezen, 13 Aralık: tek not sistemi). Program İlerlemesi toplu bir ekran
// olduğu için yalnız ekip ve program konulu uyarılar listelenir, kişi adı yok.
// Not ekleme ve düzenleme Uyarılar ekranındaki karar notuyla yapılır.

export const KONTROL_LISTESI_METINLERI = {
  baslik: "Kontrol listesi · İlerleme yok",
  turKapali: "İlerleme yok uyarısı kapalı",
  bos: 'Açık "İlerleme yok" uyarısı yok.',
  okunamadi: "Kontrol listesi okunamadı.",
  kontrolEdildi: "Kontrol edildi",
  kontrolEdilmedi: "Kontrol edilmedi",
} as const;

export interface KontrolSatiri {
  id: string;
  konu: string;
  aciklama: string;
  kontrolEdildi: boolean;
  /** Karar notu; yoksa null. */
  not: string | null;
  /** Notu eklemek ya da düzenlemek için Uyarılar ekranı (süzülmüş). */
  uyarilarAdresi: string;
}

export type KontrolListesi =
  | { durum: "gizli" }
  | { durum: "hata" }
  | { durum: "tur_kapali" }
  | { durum: "liste"; satirlar: KontrolSatiri[] };

const TUR = "ilerleme_yok";

function konuAdi(
  u: OkunanUyari,
  ekipAdlari: ReadonlyMap<string, string>,
): string | null {
  if (u.konu.tur === "program") return "Program";
  if (u.konu.tur === "ekip") return ekipAdlari.get(u.konu.id) ?? "Ekip";
  return null;
}

/**
 * Uyarı okumasından kontrol listesi. Uyarı izni yoksa bölüm hiç görünmez
 * (gizli). Tür kapalıysa liste boş diye sorun yokmuş gibi görünmez.
 */
export function kontrolListesi(
  okuma: UyariOkumaSonucu,
  ekipAdlari: ReadonlyMap<string, string>,
): KontrolListesi {
  if (okuma.durum === "yetkisiz") return { durum: "gizli" };
  if (okuma.durum === "hata") return { durum: "hata" };
  if (okuma.turler.find((t) => t.kod === TUR)?.acik === false)
    return { durum: "tur_kapali" };
  const satirlar: KontrolSatiri[] = [];
  for (const u of okuma.acik) {
    if (u.tur !== TUR) continue;
    const konu = konuAdi(u, ekipAdlari);
    if (konu === null) continue;
    const sorgu = new URLSearchParams({ tur: TUR });
    if (u.konu.tur === "ekip") sorgu.set("ekip", u.konu.id);
    satirlar.push({
      id: u.id,
      konu,
      aciklama: u.aciklama,
      kontrolEdildi: kararAlindiMi(u),
      not: u.kararNotu?.metin ?? null,
      uyarilarAdresi: `/uyarilar?${sorgu}`,
    });
  }
  return { durum: "liste", satirlar };
}
