// Sprint ürünleri V8 (tuval "Ürünler · Sprint ürünleri V8", 20 Aralık): dönem,
// gelişim programı (dal), tür ve aşamaya göre ürün sayıları. Saf hesap; veri
// features/uretim-urunleri/veri.ts'ten.
//
// Veri kuralları (Beyin + divizyon-veri, veri-kontrol2):
// - Dal = categories.unit; tür = kategori adı (Yapay zekâ dahil, gizlenmez).
// - Aşama = Marketplace olgunluğu (Demo, Beta, Yayında, Durduruldu); boşsa
//   "Veri yok". Tasarımdaki Fikir/Prototip/MVP eşlemesi PO'da, uydurulmaz.
// - Dönem = periods.name; "QA" ile başlayan test dönemleri ve ürünleri
//   gösterilmez; dönemi olmayan ürün "Dönemsiz".
// - Yayına çıkan = olgunluğu Yayında (live) olan ürün.

import {
  OLGUNLUK_SEVIYELERI,
  type OlgunlukSeviyesi,
} from "@/lib/urun-kurallari";

export const VERI_YOK = "Veri yok";
export const DONEMSIZ = "Dönemsiz";

export const DALLAR = [
  { kod: "yazilim", ad: "Yazılım" },
  { kod: "animasyon", ad: "Animasyon" },
  { kod: "yeni_medya", ad: "Yeni Medya" },
] as const;

/** Aşamalar, ilerlemiş olandan başlayarak (kutuda üstte); sonda "Veri yok". */
export const ASAMALAR: readonly { kod: OlgunlukSeviyesi | null; ad: string }[] =
  [
    ...(["live", "beta", "demo", "discontinued"] as const).map((kod) => ({
      kod,
      ad: OLGUNLUK_SEVIYELERI.find((s) => s.kod === kod)!.ad,
    })),
    { kod: null, ad: VERI_YOK },
  ];

export interface SprintUrunu {
  donem: string;
  dal: string;
  tur: string;
  asama: OlgunlukSeviyesi | null;
}

/** Ürün listesinden ekrana giden satırlar; QA dönemindeki ürünler düşer. */
export function sprintUrunleri(
  urunler: readonly {
    id: string;
    kategori: string | null;
    olgunluk: OlgunlukSeviyesi | null;
  }[],
  dalDonem: ReadonlyMap<string, { dal: string | null; donem: string | null }>,
): SprintUrunu[] {
  return urunler.flatMap((u) => {
    const ek = dalDonem.get(u.id);
    if (ek?.donem && /^QA\b/i.test(ek.donem)) return [];
    return [
      {
        donem: ek?.donem ?? DONEMSIZ,
        dal: DALLAR.find((d) => d.kod === ek?.dal)?.ad ?? VERI_YOK,
        tur: u.kategori ?? VERI_YOK,
        asama: u.olgunluk,
      },
    ];
  });
}

/** Dönemler ada göre sıralı (2024 Güz, 2025 Güz…), "Dönemsiz" sonda. */
export function donemler(urunler: readonly SprintUrunu[]): string[] {
  const adlar = [...new Set(urunler.map((u) => u.donem))];
  return [
    ...adlar
      .filter((d) => d !== DONEMSIZ)
      .sort((a, b) => a.localeCompare(b, "tr")),
    ...(adlar.includes(DONEMSIZ) ? [DONEMSIZ] : []),
  ];
}

/** Varsayılan dönem: en son gerçek dönem; yoksa ilk. */
export function varsayilanDonem(liste: readonly string[]): string | null {
  return liste.filter((d) => d !== DONEMSIZ).at(-1) ?? liste[0] ?? null;
}

/** Bir öncekiyle karşılaştırma yalnız gerçek dönemler arasında. */
export function oncekiDonem(
  liste: readonly string[],
  donem: string,
): string | null {
  if (donem === DONEMSIZ) return null;
  const i = liste.indexOf(donem);
  return i > 0 ? liste[i - 1] : null;
}

export interface Sutun {
  ad: string;
  /** Aşama sırasıyla (ASAMALAR) sayılar. */
  asamalar: number[];
  toplam: number;
}

/** Ürünleri bir alana göre sütunlara böler; sıra: büyükten küçüğe, "Veri yok" sonda. */
export function sutunlar(
  urunler: readonly SprintUrunu[],
  alan: "dal" | "tur",
): Sutun[] {
  const gruplar = new Map<string, SprintUrunu[]>();
  for (const u of urunler)
    gruplar.set(u[alan], [...(gruplar.get(u[alan]) ?? []), u]);
  return [...gruplar]
    .map(([ad, us]) => ({
      ad,
      asamalar: ASAMALAR.map((a) => us.filter((u) => u.asama === a.kod).length),
      toplam: us.length,
    }))
    .sort(
      (a, b) =>
        Number(a.ad === VERI_YOK) - Number(b.ad === VERI_YOK) ||
        b.toplam - a.toplam ||
        a.ad.localeCompare(b.ad, "tr"),
    );
}

export function yuzde(pay: number, payda: number): number | null {
  return payda ? Math.round((pay / payda) * 100) : null;
}
