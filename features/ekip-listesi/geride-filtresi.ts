import type { EkipDurumu } from "@/lib/ekip-durumu";

// Geride göstergesi, filtresi, sıralaması ve ekip araması · T-49.1 · T-50.1
//
// Ekip listesinde (/program):
//   - Kaç ekibin "Geride" olduğunu sayar ("Veri eksik" sayılmaz; yoksa 0).
//   - ?durum=geride ile yalnızca geride ekipleri süzer.
//   - ?ara= ile ekip adını Türkçe büyük/küçük harf duyarsız arar; geride
//     filtresiyle birlikte iki koşulu birden uygular.
//   - ?sirala=gecikmis|gecikme|ad ile sıralar:
//       · gecikmis: en çok gecikmiş kart üstte, eşitlikte en uzun gecikme,
//         sonra ekip adı (A–Z)
//       · gecikme: en uzun gecikme (gün) üstte, eşitlikte gecikmiş kart sayısı,
//         sonra ekip adı (A–Z)
//       · ad: ekip adı (A–Z)

export const DURUM_PARAMETRESI = "durum";
export const GERIDE_FILTRE_DEGERI = "geride";
export const SIRALA_PARAMETRESI = "sirala";
export const ARA_PARAMETRESI = "ara";

export const GERIDE_EKIP_YOK_METNI = "Geride kalan ekip yok.";
export const FILTRE_ESLESME_YOK_METNI = "Filtrelere uyan ekip bulunamadı.";

export const SIRALAMA_SECENEKLERI = ["ad", "gecikmis", "gecikme"] as const;
export type EkipSiralamasi = (typeof SIRALAMA_SECENEKLERI)[number];

export const SIRALAMA_ADLARI: Record<EkipSiralamasi, string> = {
  ad: "Ekip adı (A–Z)",
  gecikmis: "Gecikmiş kart sayısı",
  gecikme: "En uzun gecikme (gün)",
};

const trSirala = new Intl.Collator("tr", { sensitivity: "base" });

const tekDeger = (p: string | string[] | undefined) =>
  Array.isArray(p) ? p[0] : p;

/** Adresteki ?durum=geride filtresi açık mı? */
export function yalnizcaGerideOku(
  parametre: string | string[] | undefined,
): boolean {
  return tekDeger(parametre) === GERIDE_FILTRE_DEGERI;
}

/** Adresteki ?sirala= değerini okur; geçersizse varsayılan "ad". */
export function siralamaOku(
  parametre: string | string[] | undefined,
): EkipSiralamasi {
  const deger = tekDeger(parametre);
  return (SIRALAMA_SECENEKLERI as readonly string[]).includes(deger ?? "")
    ? (deger as EkipSiralamasi)
    : "ad";
}

/** Adresteki ?ara= ekip aramasını okur. */
export function ekipAramasiOku(
  parametre: string | string[] | undefined,
): string {
  return (tekDeger(parametre) ?? "").trim();
}

/**
 * Geride durumundaki ekip sayısı. "Veri eksik" ve diğer durumlar sayılmaz;
 * geride ekip yoksa 0 döner (AC-49.1).
 */
export function gerideEkipSayisi(
  satirlar: readonly { durum: EkipDurumu | null }[],
): number {
  let sayi = 0;
  for (const s of satirlar) {
    if (s.durum?.durum === "geride") sayi++;
  }
  return sayi;
}

/**
 * Yalnızca geride filtresi açıksa sadece "Geride" durumundaki ekipleri döndürür;
 * kapalıysa tüm satırları korur (AC-49.3).
 */
export function gerideFiltrele<T extends { durum: EkipDurumu | null }>(
  satirlar: readonly T[],
  yalnizcaGeride: boolean,
): T[] {
  if (!yalnizcaGeride) return [...satirlar];
  return satirlar.filter((s) => s.durum?.durum === "geride");
}

/** Ekip adına göre Türkçe büyük/küçük harf duyarsız arama (AC-50.2). */
export function ekipAra<T extends { ad: string }>(
  satirlar: readonly T[],
  arama: string,
): T[] {
  const aranan = arama.trim().toLocaleLowerCase("tr-TR");
  if (aranan === "") return [...satirlar];
  return satirlar.filter((s) =>
    s.ad.toLocaleLowerCase("tr-TR").includes(aranan),
  );
}

function gecikmisSayisi(satir: { durum: EkipDurumu | null }): number {
  return satir.durum?.durum === "geride"
    ? satir.durum.gecikmisKartlar.length
    : 0;
}

function gecikmeGunu(satir: {
  durum: EkipDurumu | null;
  enUzunGecikmeGunu?: number | null;
}): number {
  return satir.durum?.durum === "geride" ? (satir.enUzunGecikmeGunu ?? 0) : 0;
}

/**
 * Ekipleri seçilen düzene göre sıralar (AC-50.1).
 *   - gecikmis: gecikmiş kart sayısı azalan → en uzun gecikme azalan → ad artan
 *   - gecikme:  en uzun gecikme azalan → gecikmiş kart sayısı azalan → ad artan
 *   - ad:       ekip adı artan (Türkçe)
 */
export function ekipleriSirala<
  T extends {
    ad: string;
    durum: EkipDurumu | null;
    enUzunGecikmeGunu?: number | null;
  },
>(satirlar: readonly T[], siralama: EkipSiralamasi): T[] {
  const kopya = [...satirlar];
  if (siralama === "gecikmis") {
    return kopya.sort(
      (a, b) =>
        gecikmisSayisi(b) - gecikmisSayisi(a) ||
        gecikmeGunu(b) - gecikmeGunu(a) ||
        trSirala.compare(a.ad, b.ad),
    );
  }
  if (siralama === "gecikme") {
    return kopya.sort(
      (a, b) =>
        gecikmeGunu(b) - gecikmeGunu(a) ||
        gecikmisSayisi(b) - gecikmisSayisi(a) ||
        trSirala.compare(a.ad, b.ad),
    );
  }
  return kopya.sort((a, b) => trSirala.compare(a.ad, b.ad));
}
