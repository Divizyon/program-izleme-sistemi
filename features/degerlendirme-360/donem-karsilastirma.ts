// İki dönem karşılaştırması · E5-T04
// (US-5.2.1 dönem seçimi, US-5.2.2 program, US-5.2.3 ekip, US-5.2.4 katılımcı)
//
// Saf hesap katmanı. Girdi, 360°'ın verdiği katılımcı × yetkinlik × dönem
// puanlarıdır (değerlendirici türüne göre ya da birleşik). Değişim, 360°'ın iki
// dönem için verdiği değerlerin farkıdır; puanlar yeniden hesaplanmaz. Ekip ve
// program değeri katılımcı ortalamasıdır (kart: toplulaştırma Program İzleme
// tarafında). Dönem seçenekleri E5-T01'in seçici listesinden gelir (en yeni
// üstte); "dönem"in ne olduğu (sprint mi, ekip dönemi mi) bu katmanı
// değiştirmez.
//
// Seviye geçişi bu katmanda yok (E5-T10).

/* ------------------------------------------------------------- Girdi */

export const DEGERLENDIRICILER = [
  { kod: "genel", ad: "Genel" },
  { kod: "oz", ad: "Öz" },
  { kod: "akran", ad: "Akran" },
  { kod: "mentor", ad: "Mentor" },
  { kod: "program", ad: "Program yürütücüsü" },
] as const;

export type Degerlendirici = (typeof DEGERLENDIRICILER)[number]["kod"];

/** Bir katılımcının bir dönemde bir yetkinlikteki puanı (360°'ın verdiği). */
export interface PuanKaydi {
  /** E5-T01 seçeneğinin anahtarı. */
  donem: string;
  katilimciId: string;
  katilimciAdi: string;
  /** Katılımcının o dönemdeki ekibi. */
  ekip: string;
  yetkinlik: string;
  degerlendirici: Degerlendirici;
  /** 360 vermediyse null. */
  puan: number | null;
  /**
   * Bu puan akran eşiği yüzünden gösterilmiyor (akran sayısı 3'ün altında;
   * K9). Yalnızca akran ve genel puanda true olur; öz, mentor ve program
   * puanı eşikten etkilenmez.
   */
  akranEsigiAltinda: boolean;
}

/** Seçici seçeneği (E5-T01, en yeni üstte). */
export interface DonemSecenegi {
  anahtar: string;
  ad: string;
}

/* ------------------------------------------------------ Dönem seçimi */

export type KarsilastirmaSecimi =
  | {
      durum: "secili";
      /** Eski dönem. */
      baslangic: DonemSecenegi;
      /** Yeni dönem. */
      karsilastirma: DonemSecenegi;
    }
  | { durum: "tek_donem" }
  | { durum: "donem_yok" };

export const KARSILASTIRMA_METINLERI = {
  tekDonem:
    "Sonucu olan tek dönem var; karşılaştırma ikinci dönemin sonuçları yayımlanınca yapılabilir.",
  donemYok: "Sonucu olan dönem yok.",
  ayniDonem: "Aynı dönem iki kez seçilemez.",
  baslangicta: (ad: string) => `${ad} döneminde değerlendirmesi yok`,
  akranEsigi: (ad: string) =>
    `${ad} döneminde akran sayısı 3'ten az; bu puan gösterilmiyor`,
  ekipTekDonem: (ad: string) =>
    `Yalnızca ${ad} döneminde sonucu var; değişim gösterilmiyor`,
} as const;

/**
 * Açılış seçimi: sonucu olan son iki ardışık dönem. Seçenekler en yeni
 * üstte geldiği için karşılaştırma ilk, başlangıç ikinci seçenektir.
 */
export function varsayilanSecim(
  secenekler: readonly DonemSecenegi[],
): KarsilastirmaSecimi {
  if (secenekler.length === 0) return { durum: "donem_yok" };
  if (secenekler.length === 1) return { durum: "tek_donem" };
  return {
    durum: "secili",
    baslangic: secenekler[1],
    karsilastirma: secenekler[0],
  };
}

/**
 * Seçimi değiştirir. İki dönem aynı olamaz. Seçilen iki dönemden eski olan
 * başlangıç, yeni olan karşılaştırma olur (kullanıcı hangi kutudan seçerse
 * seçsin). Geçersiz seçimde hata ve önceki seçim döner.
 */
export function secimiDegistir(
  secim: KarsilastirmaSecimi,
  hangisi: "baslangic" | "karsilastirma",
  anahtar: string,
  secenekler: readonly DonemSecenegi[],
): { secim: KarsilastirmaSecimi; hata: string | null } {
  if (secim.durum !== "secili") return { secim, hata: null };
  const yeni = secenekler.find((s) => s.anahtar === anahtar);
  if (!yeni) return { secim, hata: null };
  const diger = hangisi === "baslangic" ? secim.karsilastirma : secim.baslangic;
  if (diger.anahtar === yeni.anahtar) {
    return { secim, hata: KARSILASTIRMA_METINLERI.ayniDonem };
  }
  const sira = (s: DonemSecenegi) =>
    secenekler.findIndex((x) => x.anahtar === s.anahtar);
  // En yeni üstte: sırası küçük olan daha yeni.
  const [karsilastirma, baslangic] =
    sira(yeni) < sira(diger) ? [yeni, diger] : [diger, yeni];
  return { secim: { durum: "secili", baslangic, karsilastirma }, hata: null };
}

/**
 * Ardışık olmayan seçimde aradaki dönemler, eskiden yeniye. Bunların
 * sonuçları sırayla görülebilir; değişim yine seçilen iki dönem arasındadır.
 */
export function aradakiDonemler(
  secenekler: readonly DonemSecenegi[],
  secim: KarsilastirmaSecimi,
): DonemSecenegi[] {
  if (secim.durum !== "secili") return [];
  const yeni = secenekler.findIndex(
    (s) => s.anahtar === secim.karsilastirma.anahtar,
  );
  const eski = secenekler.findIndex(
    (s) => s.anahtar === secim.baslangic.anahtar,
  );
  return secenekler.slice(yeni + 1, eski).reverse();
}

/* ---------------------------------------------------------- Değişim */

export type Yon = "artis" | "azalis" | "degisim_yok";

/** Yön sayıya bakmadan ayırt edilir: işaret ve yazı birlikte. */
export const YON_GORUNUMU: Record<Yon, { isaret: string; metin: string }> = {
  artis: { isaret: "▲", metin: "Artış" },
  azalis: { isaret: "▼", metin: "Azalış" },
  degisim_yok: { isaret: "●", metin: "Değişim yok" },
};

/**
 * Kayan nokta artığını temizler (0.1 + 0.2 gibi); 360'ın verdiği değerin
 * anlamlı basamaklarını değiştirmez.
 */
function temizle(sayi: number): number {
  return Number.parseFloat(sayi.toPrecision(12));
}

export interface Degisim {
  baslangic: number;
  karsilastirma: number;
  /** karşılaştırma − başlangıç */
  fark: number;
  yon: Yon;
}

export function degisim(baslangic: number, karsilastirma: number): Degisim {
  const fark = temizle(karsilastirma - baslangic);
  return {
    baslangic,
    karsilastirma,
    fark,
    yon: fark > 0 ? "artis" : fark < 0 ? "azalis" : "degisim_yok",
  };
}

/** Gösterilebilir puan: 360 verdi ve akran eşiğinin altında değil. */
function gosterilir(k: PuanKaydi | undefined): k is PuanKaydi & {
  puan: number;
} {
  return k !== undefined && k.puan !== null && !k.akranEsigiAltinda;
}

function ortalama(sayilar: readonly number[]): number | null {
  if (sayilar.length === 0) return null;
  return temizle(sayilar.reduce((t, s) => t + s, 0) / sayilar.length);
}

function tr(a: string, b: string): number {
  return a.localeCompare(b, "tr");
}

/* ---------------------------------------------------------- Katılımcı */

export type DegisimHucresi =
  | { durum: "var"; degisim: Degisim }
  /** Değişim gösterilmez; neden yazılır. */
  | { durum: "yok"; neden: string };

export interface KatilimciDegisimi {
  katilimciId: string;
  katilimciAdi: string;
  /** Karşılaştırma dönemindeki ekibi; yoksa başlangıçtaki. */
  ekip: string;
  /** Yetkinlik adına göre sıralı. */
  yetkinlikler: { yetkinlik: string; hucre: DegisimHucresi }[];
}

function anahtar(k: Pick<PuanKaydi, "katilimciId" | "yetkinlik">): string {
  return `${k.katilimciId}\u0000${k.yetkinlik}`;
}

function hucre(
  a: PuanKaydi | undefined,
  b: PuanKaydi | undefined,
  secim: Extract<KarsilastirmaSecimi, { durum: "secili" }>,
): DegisimHucresi {
  const M = KARSILASTIRMA_METINLERI;
  if (a === undefined || (a.puan === null && !a.akranEsigiAltinda)) {
    return { durum: "yok", neden: M.baslangicta(secim.baslangic.ad) };
  }
  if (b === undefined || (b.puan === null && !b.akranEsigiAltinda)) {
    return { durum: "yok", neden: M.baslangicta(secim.karsilastirma.ad) };
  }
  if (a.akranEsigiAltinda) {
    return { durum: "yok", neden: M.akranEsigi(secim.baslangic.ad) };
  }
  if (b.akranEsigiAltinda) {
    return { durum: "yok", neden: M.akranEsigi(secim.karsilastirma.ad) };
  }
  return { durum: "var", degisim: degisim(a.puan!, b.puan!) };
}

/**
 * Katılımcı düzeyi (US-5.2.4): her katılımcı için yetkinlik bazında başlangıç,
 * karşılaştırma ve değişim; seçilen değerlendirici türüne göre. Yalnızca bir
 * dönemde değerlendirilen ya da bir dönemde akran eşiğinin altında kalan
 * katılımcının o puanı için değişim gösterilmez, nedeni yazılır.
 */
export function katilimciDegisimleri(
  kayitlar: readonly PuanKaydi[],
  secim: KarsilastirmaSecimi,
  degerlendirici: Degerlendirici = "genel",
): KatilimciDegisimi[] {
  if (secim.durum !== "secili") return [];
  const sec = (donem: string) =>
    new Map(
      kayitlar
        .filter((k) => k.donem === donem && k.degerlendirici === degerlendirici)
        .map((k) => [anahtar(k), k]),
    );
  const a = sec(secim.baslangic.anahtar);
  const b = sec(secim.karsilastirma.anahtar);

  const kisiler = new Map<string, KatilimciDegisimi>();
  for (const k of new Set([...a.keys(), ...b.keys()])) {
    const ka = a.get(k);
    const kb = b.get(k);
    const ornek = (kb ?? ka)!;
    const kisi = kisiler.get(ornek.katilimciId) ?? {
      katilimciId: ornek.katilimciId,
      katilimciAdi: ornek.katilimciAdi,
      ekip: ornek.ekip,
      yetkinlikler: [],
    };
    kisi.yetkinlikler.push({
      yetkinlik: ornek.yetkinlik,
      hucre: hucre(ka, kb, secim),
    });
    kisiler.set(ornek.katilimciId, kisi);
  }
  return [...kisiler.values()]
    .map((k) => ({
      ...k,
      yetkinlikler: k.yetkinlikler.sort((x, y) => tr(x.yetkinlik, y.yetkinlik)),
    }))
    .sort((x, y) => tr(x.ekip, y.ekip) || tr(x.katilimciAdi, y.katilimciAdi));
}

/** Katılımcılar ekiplerine göre gruplu (ekip adı sırasıyla). */
export function ekibeGoreGrupla(
  kisiler: readonly KatilimciDegisimi[],
): { ekip: string; katilimcilar: KatilimciDegisimi[] }[] {
  const gruplar = new Map<string, KatilimciDegisimi[]>();
  for (const k of kisiler) {
    gruplar.set(k.ekip, [...(gruplar.get(k.ekip) ?? []), k]);
  }
  return [...gruplar.entries()]
    .sort(([x], [y]) => tr(x, y))
    .map(([ekip, katilimcilar]) => ({ ekip, katilimcilar }));
}

function sadelestir(metin: string): string {
  return metin.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr");
}

/** Adla arama: Türkçe büyük/küçük harf ve boşluk farkı gözetilmez. */
export function adlaAra(
  kisiler: readonly KatilimciDegisimi[],
  arama: string,
): KatilimciDegisimi[] {
  const a = sadelestir(arama);
  if (a === "") return [...kisiler];
  return kisiler.filter((k) => sadelestir(k.katilimciAdi).includes(a));
}

/* ------------------------------------------------- Program ve ekip */

export interface YetkinlikDegisimi {
  yetkinlik: string;
  hucre: DegisimHucresi;
}

/**
 * Bir kayıt kümesinin yetkinlik bazında katılımcı ortalaması (dönem
 * başına). Gösterilemeyen puan (360 vermedi, akran eşiği altında)
 * ortalamaya girmez.
 */
function yetkinlikOrtalamalari(
  kayitlar: readonly PuanKaydi[],
): Map<string, number> {
  const puanlar = new Map<string, number[]>();
  for (const k of kayitlar) {
    if (!gosterilir(k)) continue;
    puanlar.set(k.yetkinlik, [...(puanlar.get(k.yetkinlik) ?? []), k.puan]);
  }
  const sonuc = new Map<string, number>();
  for (const [y, p] of puanlar) {
    const o = ortalama(p);
    if (o !== null) sonuc.set(y, o);
  }
  return sonuc;
}

function ortalamaDegisimleri(
  a: Map<string, number>,
  b: Map<string, number>,
  secim: Extract<KarsilastirmaSecimi, { durum: "secili" }>,
): YetkinlikDegisimi[] {
  return [...new Set([...a.keys(), ...b.keys()])].sort(tr).map((yetkinlik) => {
    const x = a.get(yetkinlik);
    const y = b.get(yetkinlik);
    if (x === undefined) {
      return {
        yetkinlik,
        hucre: {
          durum: "yok",
          neden: KARSILASTIRMA_METINLERI.baslangicta(secim.baslangic.ad),
        },
      };
    }
    if (y === undefined) {
      return {
        yetkinlik,
        hucre: {
          durum: "yok",
          neden: KARSILASTIRMA_METINLERI.baslangicta(secim.karsilastirma.ad),
        },
      };
    }
    return { yetkinlik, hucre: { durum: "var", degisim: degisim(x, y) } };
  });
}

function donemKayitlari(
  kayitlar: readonly PuanKaydi[],
  donem: string,
  degerlendirici: Degerlendirici,
): PuanKaydi[] {
  return kayitlar.filter(
    (k) => k.donem === donem && k.degerlendirici === degerlendirici,
  );
}

/**
 * Program düzeyi (US-5.2.2): her yetkinlikte iki dönemin katılımcı
 * ortalaması ve değişimi.
 */
export function programDegisimi(
  kayitlar: readonly PuanKaydi[],
  secim: KarsilastirmaSecimi,
  degerlendirici: Degerlendirici = "genel",
): YetkinlikDegisimi[] {
  if (secim.durum !== "secili") return [];
  return ortalamaDegisimleri(
    yetkinlikOrtalamalari(
      donemKayitlari(kayitlar, secim.baslangic.anahtar, degerlendirici),
    ),
    yetkinlikOrtalamalari(
      donemKayitlari(kayitlar, secim.karsilastirma.anahtar, degerlendirici),
    ),
    secim,
  );
}

export type EkipDegisimi =
  | { ekip: string; durum: "iki_donem"; yetkinlikler: YetkinlikDegisimi[] }
  /** Yalnızca bir dönemde sonucu olan ekip: değişim yok, neden yazılır. */
  | { ekip: string; durum: "tek_donem"; neden: string };

/**
 * Ekip düzeyi (US-5.2.3): iki dönemde de sonucu olan ekipler, yetkinlik
 * bazında katılımcı ortalamasının değişimiyle. Yalnızca bir dönemde sonucu
 * olan ekip ayrıca nedeniyle döner. Katılımcı, her dönemde o dönemki ekibine
 * sayılır.
 */
export function ekipDegisimleri(
  kayitlar: readonly PuanKaydi[],
  secim: KarsilastirmaSecimi,
  degerlendirici: Degerlendirici = "genel",
): EkipDegisimi[] {
  if (secim.durum !== "secili") return [];
  const a = donemKayitlari(kayitlar, secim.baslangic.anahtar, degerlendirici);
  const b = donemKayitlari(
    kayitlar,
    secim.karsilastirma.anahtar,
    degerlendirici,
  );
  const ekipler = new Set([...a, ...b].map((k) => k.ekip));
  return [...ekipler].sort(tr).map((ekip): EkipDegisimi => {
    const ea = a.filter((k) => k.ekip === ekip);
    const eb = b.filter((k) => k.ekip === ekip);
    if (ea.length === 0) {
      return {
        ekip,
        durum: "tek_donem",
        neden: KARSILASTIRMA_METINLERI.ekipTekDonem(secim.karsilastirma.ad),
      };
    }
    if (eb.length === 0) {
      return {
        ekip,
        durum: "tek_donem",
        neden: KARSILASTIRMA_METINLERI.ekipTekDonem(secim.baslangic.ad),
      };
    }
    return {
      ekip,
      durum: "iki_donem",
      yetkinlikler: ortalamaDegisimleri(
        yetkinlikOrtalamalari(ea),
        yetkinlikOrtalamalari(eb),
        secim,
      ),
    };
  });
}

/**
 * Ekipleri seçilen yetkinlikteki değişime göre sıralar (büyükten küçüğe);
 * değişimi olmayan ve tek dönemli ekipler sonda, ad sırasıyla.
 */
export function yetkinligeGoreSirala(
  ekipler: readonly EkipDegisimi[],
  yetkinlik: string,
): EkipDegisimi[] {
  const fark = (e: EkipDegisimi): number | null => {
    if (e.durum !== "iki_donem") return null;
    const h = e.yetkinlikler.find((y) => y.yetkinlik === yetkinlik)?.hucre;
    return h?.durum === "var" ? h.degisim.fark : null;
  };
  return [...ekipler].sort((x, y) => {
    const fx = fark(x);
    const fy = fark(y);
    if (fx !== null && fy !== null && fx !== fy) return fy - fx;
    if ((fx === null) !== (fy === null)) return fx === null ? 1 : -1;
    return tr(x.ekip, y.ekip);
  });
}
