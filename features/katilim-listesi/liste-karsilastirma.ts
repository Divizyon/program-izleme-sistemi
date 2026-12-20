import { formatOran } from "@/lib/devam";

import type { TumListeKisisi } from "./tum-liste";

// Katılımcı listesi ekranının (TumListeGorunumu) saf kuralları: arama, ekip
// süzgeci, sayfalama, 2–4 kişi seçimi, özellikler ve karşılaştırma.
// Değerler tumListeModeli'nden gelir; kaynağı olmayan özellik (task)
// "Veri yok" yazar, karşılaştırmaya ve grafiğe girmez. Aktiflik skoru ve
// zamanında teslim ekranda gösterilmez (PO kararı, 20 Aralık 2026).

export const EN_AZ_SECIM = 2;
export const EN_COK_SECIM = 4;
export const SAYFA_BOYU = 10;

/** "tumu" ya da ekip adı. */
export type EkipSuzgeci = string;
export const TUMU = "tumu";

export const VERI_YOK = "Veri yok";

export function suz(
  liste: readonly TumListeKisisi[],
  ekip: EkipSuzgeci,
  arama: string,
): TumListeKisisi[] {
  const aranan = arama.trim().toLocaleLowerCase("tr-TR");
  return liste.filter(
    (k) =>
      (ekip === TUMU || k.ekip === ekip) &&
      (!aranan || k.ad.toLocaleLowerCase("tr-TR").includes(aranan)),
  );
}

export function sayfaSayisi(adet: number, boy: number): number {
  return Math.max(1, Math.ceil(adet / boy));
}

export function sayfa<T>(liste: readonly T[], no: number, boy: number): T[] {
  const n = Math.min(Math.max(1, no), sayfaSayisi(liste.length, boy));
  return liste.slice((n - 1) * boy, n * boy);
}

export function secimiDegistir(
  secili: readonly string[],
  id: string,
): string[] {
  if (secili.includes(id)) return secili.filter((s) => s !== id);
  if (secili.length >= EN_COK_SECIM) return [...secili];
  return [...secili, id];
}

type Bicim = "yuzde" | "puan" | "sprint";

export interface Ozellik {
  anahtar: string;
  ad: string;
  /** Tablo sütun başlığı. */
  kisa: string;
  bicim: Bicim;
  /** null: kaynağı yok ya da kişinin değeri yok. */
  deger: (k: TumListeKisisi) => number | null;
  /** Çubuk ve grafik için en büyük değer; toplamSprint sprint sayısıdır. */
  enBuyuk: (toplamSprint: number) => number;
  /** false: veri kaynağı henüz yok (task). */
  kaynakVar: boolean;
}

const VERISIZ = () => null;

export const OZELLIKLER: readonly Ozellik[] = [
  {
    anahtar: "etkinlik",
    ad: "Etkinlik katılımı",
    kisa: "Etkinlik katılımı",
    bicim: "yuzde",
    deger: (k) => k.etkinlikOrani,
    enBuyuk: () => 100,
    kaynakVar: true,
  },
  {
    anahtar: "sprint",
    ad: "Katıldığı sprint",
    kisa: "Sprint",
    bicim: "sprint",
    deger: (k) => k.katildigiSprint,
    enBuyuk: (n) => n,
    kaynakVar: true,
  },
  {
    anahtar: "devam",
    ad: "Ortalama devam",
    kisa: "Ort. devam",
    bicim: "yuzde",
    deger: (k) => k.ortalamaDevam,
    enBuyuk: () => 100,
    kaynakVar: true,
  },
  {
    anahtar: "task",
    ad: "Tamamlanan task",
    kisa: "Task",
    bicim: "puan",
    deger: VERISIZ,
    enBuyuk: () => 0,
    kaynakVar: false,
  },
  {
    // Tam katıldığı sprintlerin başlamış sprintlere oranı (Tam: sprint
    // devamı ≥ %80, SPRINT_ESIKLERI). PO'ya açık nokta: Kısmen sayılsın mı?
    anahtar: "sprintKatilimi",
    ad: "Sprint katılımı",
    kisa: "Sprint katılımı",
    bicim: "yuzde",
    deger: (k) =>
      k.sprintler.length === 0
        ? null
        : (k.sprintler.filter((s) => s.durum === "tam").length /
            k.sprintler.length) *
          100,
    enBuyuk: () => 100,
    kaynakVar: true,
  },
];

/** Grafik ve karşılaştırma yalnız kaynağı olan özelliklerle yapılır. */
export const KAYNAKLI_OZELLIKLER = OZELLIKLER.filter((o) => o.kaynakVar);

const ondalik = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

/** Tablo hücresi: kaynağı yoksa "—", sayılar kısa. */
export function hucre(
  o: Ozellik,
  k: TumListeKisisi,
  toplamSprint: number,
): string {
  const d = o.deger(k);
  if (d === null) return "—";
  switch (o.bicim) {
    case "yuzde":
      return formatOran(d);
    case "puan":
      return ondalik.format(Math.round(d));
    case "sprint":
      return `${d} / ${toplamSprint}`;
  }
}

/** Kartlarda: kaynağı yoksa "Veri yok". */
export function bicimle(
  o: Ozellik,
  k: TumListeKisisi,
  toplamSprint: number,
): string {
  const d = o.deger(k);
  if (d === null) return o.kaynakVar ? "—" : VERI_YOK;
  if (o.bicim === "puan") return `${ondalik.format(Math.round(d))} / 100`;
  return hucre(o, k, toplamSprint);
}

function birim(o: Ozellik): string {
  return o.bicim === "sprint" ? "sprint" : "puan";
}

export interface Karsilastirma {
  ozellik: Ozellik;
  ondeOlanlar: string[];
  /** "Oğuz +5 puan", "Eşit" ya da "—" (karşılaştıracak değer yok). */
  metin: string;
}

/**
 * En yüksek değer önde; fark en yakın takipçiye göre. Değeri olmayan kişi
 * karşılaştırmaya girmez; değeri olan iki kişi yoksa "—".
 */
export function karsilastir(
  kisiler: readonly TumListeKisisi[],
): Karsilastirma[] {
  return KAYNAKLI_OZELLIKLER.map((o) => {
    const d = (k: TumListeKisisi) => {
      const v = o.deger(k);
      return v === null ? null : Math.round(v * 10) / 10;
    };
    const degerli = kisiler.filter((k) => d(k) !== null);
    if (degerli.length < 2) {
      return { ozellik: o, ondeOlanlar: [], metin: "—" };
    }
    const enYuksek = Math.max(...degerli.map((k) => d(k)!));
    const onde = degerli.filter((k) => d(k) === enYuksek);
    const digerleri = degerli
      .filter((k) => d(k) !== enYuksek)
      .map((k) => d(k)!);
    if (onde.length !== 1 || digerleri.length === 0) {
      return { ozellik: o, ondeOlanlar: onde.map((k) => k.id), metin: "Eşit" };
    }
    const fark = Math.round((enYuksek - Math.max(...digerleri)) * 10) / 10;
    const ilkAd = onde[0]!.ad.split(" ")[0];
    return {
      ozellik: o,
      ondeOlanlar: [onde[0]!.id],
      metin: `${ilkAd} +${ondalik.format(fark)} ${birim(o)}`,
    };
  });
}

/**
 * Genel profil (radar) başta tüm özellikleri gösterir; köşe sayısı özellik
 * sayısı kadardır. "Filtrele" ile istenen özellikler grafikten çıkarılır.
 * En az 3 köşe kalır (daha azında şekil oluşmaz).
 */
export const RADAR_EN_AZ = 3;

/** Başta tüm özellikler seçili. */
export function ilkRadarSecimi(
  ozellikler: readonly Ozellik[] = KAYNAKLI_OZELLIKLER,
): string[] {
  return ozellikler.map((o) => o.anahtar);
}

/** Seçimi aç/kapat; 3'ün altına düşürmez. */
export function radarSeciminiDegistir(
  secili: readonly string[],
  anahtar: string,
): string[] {
  if (secili.includes(anahtar)) {
    return secili.length <= RADAR_EN_AZ
      ? [...secili]
      : secili.filter((a) => a !== anahtar);
  }
  return [...secili, anahtar];
}

/** Seçili özellikler, listedeki sırayla. */
export function radarOzellikleri(
  secili: readonly string[],
  ozellikler: readonly Ozellik[] = KAYNAKLI_OZELLIKLER,
): Ozellik[] {
  return ozellikler.filter((o) => secili.includes(o.anahtar));
}

/** Grafik için 0–100 profil (değer / en büyük); değer yoksa 0. */
export function profil(
  k: TumListeKisisi,
  toplamSprint: number,
  ozellikler: readonly Ozellik[] = KAYNAKLI_OZELLIKLER,
): number[] {
  return ozellikler.map((o) => {
    const d = o.deger(k);
    const e = o.enBuyuk(toplamSprint);
    return d !== null && e > 0 ? Math.min(100, Math.max(0, (d / e) * 100)) : 0;
  });
}
