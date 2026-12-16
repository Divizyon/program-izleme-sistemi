// Direktörlük özeti · eksik ve kısmi önceki ay · E8-T08 (IZL-US8.2.2)
//
// Saf kısım: kartın "önceki ay" alanında ne yazacağı. Kartlar (E8-T02–T05)
// bağlanınca her kart kendi metriğini, bu ayın canlı değerini ve önceki
// ayın saklanan değerini (E8-T09, ay sonu kaydı) buraya verir.
//
//   - Önceki ayın değeri yoksa fark 0 gösterilmez; fark alanında
//     "önceki ay verisi yok" yazar (AC-1). Kaynağı okunamadığı için ay sonu
//     satırı yazılmamış metrik de bu durumdadır (E8-T09).
//   - Önceki ayın değeri kısmiyse değerin yanında "kısmi veri" etiketi ve
//     tarih aralığı yazar: "kısmi veri (19–30 Kasım)" (AC-2). Aralık verinin
//     başladığı günden ayın son gününe kadardır; fark yine gösterilir.
//   - İçinde bulunulan ayda yeni 360° dönemi yayımlanmadıysa gelişim
//     kartında "Bu ay yeni 360° dönemi yok." yazar (AC-3).

import {
  type Ay,
  type AylikDegisim,
  type Metrik,
  AY_ADLARI,
  ayEtiketi,
  aylikDegisim,
  istanbulAyi,
  oncekiAy,
} from "@/lib/aylik-degisim";

export const ONCEKI_AY_VERISI_YOK = "önceki ay verisi yok";
export const KISMI_VERI = "kısmi veri";
export const YENI_360_DONEMI_YOK = "Bu ay yeni 360° dönemi yok.";

const AY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const GUN = /^(\d{4})-(\d{2})-(\d{2})$/;

function aydakiGunSayisi(yil: number, ay: number): number {
  return new Date(Date.UTC(yil, ay, 0)).getUTCDate();
}

/**
 * Kısmi ayın tarih aralığı: verinin başladığı günden ayın son gününe,
 * "19–30 Kasım". Başlangıç günü ("YYYY-AA-GG", Türkiye takvimi) o ayda
 * olmalı; değilse hata verir.
 */
export function kismiAralik(ay: Ay, veriBaslangici: string): string {
  const a = AY.exec(ay);
  if (!a) throw new Error(`Geçersiz ay: ${ay}`);
  const g = GUN.exec(veriBaslangici);
  if (!g) throw new Error(`Geçersiz gün: ${veriBaslangici}`);
  if (`${g[1]}-${g[2]}` !== ay)
    throw new Error(`${veriBaslangici} ${ay} ayında değil`);

  const yil = Number(a[1]);
  const ayNo = Number(a[2]);
  const ilk = Number(g[3]);
  const son = aydakiGunSayisi(yil, ayNo);
  if (ilk < 1 || ilk > son) throw new Error(`Geçersiz gün: ${veriBaslangici}`);
  return `${ilk}–${son} ${AY_ADLARI[ayNo - 1]}`;
}

/** "kısmi veri (19–30 Kasım)" (AC-2). */
export function kismiVeriEtiketi(ay: Ay, veriBaslangici: string): string {
  return `${KISMI_VERI} (${kismiAralik(ay, veriBaslangici)})`;
}

/** Önceki ayın saklanan değeri (ay sonu kaydı, E8-T09). */
export interface OncekiAyDegeri {
  deger: number;
  kismi: boolean;
}

export interface OncekiAyGirdisi {
  metrik: Metrik;
  /** İçinde bulunulan ayın canlı değeri; okunamadıysa null. */
  simdiki: number | null;
  /** Önceki ayın ay sonu kaydı; satır yoksa null. */
  onceki: OncekiAyDegeri | null;
  /** İçinde bulunulan ay (Europe/Istanbul). */
  buAy: Ay;
  /**
   * Önceki ay kısmiyse verinin başladığı gün ("YYYY-AA-GG"); kısmi aralığı
   * yazmak için. Kısmi değilse ya da bilinmiyorsa null.
   */
  kismiBaslangic: string | null;
}

export interface OncekiAyAlani {
  /** "Kasım 2026". */
  oncekiAyEtiketi: string;
  /** Önceki ayın değeri; yoksa null (ekranda değer yazılmaz). */
  oncekiDeger: number | null;
  /** "kısmi veri (19–30 Kasım)"; aralık bilinmiyorsa "kısmi veri"; kısmi değilse null. */
  kismiEtiketi: string | null;
  degisim: AylikDegisim;
  /**
   * Fark alanında yazacak metin: "+6 puan"; önceki ay yoksa
   * "önceki ay verisi yok" (asla "0"); bu ayın değeri yoksa null.
   */
  farkMetni: string | null;
}

/** Kartın önceki ay alanı: değer, kısmi etiketi, fark ya da "veri yok". */
export function oncekiAyAlani(g: OncekiAyGirdisi): OncekiAyAlani {
  const ay = oncekiAy(g.buAy);
  const degisim = aylikDegisim(g.metrik, g.simdiki, g.onceki?.deger ?? null);

  let kismiEtiketi: string | null = null;
  if (g.onceki?.kismi) {
    kismiEtiketi =
      g.kismiBaslangic === null
        ? KISMI_VERI
        : kismiVeriEtiketi(ay, g.kismiBaslangic);
  }

  const farkMetni =
    degisim.durum === "var"
      ? degisim.farkMetni
      : degisim.durum === "onceki_yok"
        ? ONCEKI_AY_VERISI_YOK
        : null;

  return {
    oncekiAyEtiketi: ayEtiketi(ay, g.buAy),
    oncekiDeger: g.onceki?.deger ?? null,
    kismiEtiketi,
    degisim,
    farkMetni,
  };
}

/**
 * İçinde bulunulan ayda (Europe/Istanbul) yeni 360° dönemi yayımlandı mı.
 * Girdi yayımlanmış dönemlerin yayım anları (`published_at`, ISO); yayım
 * anı bilinmeyen dönem sayılmaz.
 */
export function buAyYeni360DonemiVarMi(
  yayimAnlari: readonly (string | null)[],
  buAy: Ay,
): boolean {
  return yayimAnlari.some((t) => {
    if (t === null) return false;
    const an = new Date(t);
    return !Number.isNaN(an.getTime()) && istanbulAyi(an) === buAy;
  });
}

/** Gelişim kartının mesajı: yeni dönem yoksa "Bu ay yeni 360° dönemi yok." */
export function gelisimDonemMesaji(
  yayimAnlari: readonly (string | null)[],
  buAy: Ay,
): string | null {
  return buAyYeni360DonemiVarMi(yayimAnlari, buAy) ? null : YENI_360_DONEMI_YOK;
}
