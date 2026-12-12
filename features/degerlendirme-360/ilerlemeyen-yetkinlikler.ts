// İlerlemeyen yetkinlik listeleri ve özeti · E5-T07 (US-5.4.1–5.4.7, F5.4)
//
// Saf kurallar. İşaretler E5-T06'dan gelir (Esmanur, 12 Aralık): yetkinlik,
// düzey, tür (ilerleme yok / geriledi), karşılaştırma kaynağı, eşik (varsayılan
// mı) ve değişim. Eşik kuralı tek yerde, E5-T06'da tutulur; burada eşik
// hesaplanmaz. Bu task'a kalanlar (kartlara göre):
//   - listeler ve daraltma (program, ekip, katılımcı),
//   - "kaç ardışık dönemdir" sayısı (dönem bazında işaretlerden),
//   - değerlendirici türü kırılımı (değerlendirici türüne göre puanlardan),
//   - görünümün başındaki özet.
// E5-T06 gelene kadar tipler buradadır; o gelince alan adları ona uyar.

export type Duzey = "program" | "ekip" | "katilimci";
export type IsaretTuru = "ilerleme_yok" | "geriledi";
export type KarsilastirmaKaynagi =
  "iki_donem" | "donem_ici_envanter" | "baslangictan_envanter";

/** Kırılımda gösterilen değerlendirici türleri (kart: kendini, akran, mentor, program yürütücüsü). */
export const DEGERLENDIRICI_SIRASI = [
  "self",
  "teammate",
  "mentor",
  "program_team",
] as const;
export type DegerlendiriciTuru = (typeof DEGERLENDIRICI_SIRASI)[number];

export const DEGERLENDIRICI_ADLARI: Record<DegerlendiriciTuru, string> = {
  self: "Kendisi",
  teammate: "Akran (ekip arkadaşı)",
  mentor: "Mentor",
  program_team: "Program yürütücüsü",
};

export const ISARET_ADLARI: Record<IsaretTuru, string> = {
  ilerleme_yok: "İlerleme yok",
  geriledi: "Geriledi",
};

export const KAYNAK_ADLARI: Record<KarsilastirmaKaynagi, string> = {
  iki_donem: "İki dönem arası",
  donem_ici_envanter: "Dönem içi envanter",
  baslangictan_envanter: "Programın başından bu yana envanter",
};

/** Bir dönemdeki bir işaret (E5-T06). */
export interface YetkinlikIsareti {
  /** İşaretin ait olduğu dönem; `donemler` listesindeki anahtar. */
  donem: string;
  yetkinlikId: string;
  yetkinlikAdi: string;
  duzey: Duzey;
  /** Ekip ve katılımcı düzeyinde dolu. */
  ekipId: string | null;
  ekipAdi: string | null;
  /** Yalnızca katılımcı düzeyinde dolu. */
  katilimciId: string | null;
  katilimciAdi: string | null;
  tur: IsaretTuru;
  kaynak: KarsilastirmaKaynagi;
  esik: number;
  varsayilanEsik: boolean;
  degisim: number;
}

/** Değerlendirici türüne göre değişim (kırılım için, E5-T06'dan). */
export interface DegerlendiriciDegisimi {
  donem: string;
  yetkinlikId: string;
  duzey: Duzey;
  ekipId: string | null;
  katilimciId: string | null;
  degerlendirici: DegerlendiriciTuru;
  /** null: o türde puan yok (ör. 3'ten az akran). */
  degisim: number | null;
  esik: number;
}

export interface IlerlemeGirdisi {
  /** Dönemler eskiden yeniye; sonuncusu seçili karşılaştırma dönemi. */
  donemler: readonly string[];
  isaretler: readonly YetkinlikIsareti[];
  kirilim: readonly DegerlendiriciDegisimi[];
}

/** Ekranda bir işaret: seçili dönemdeki işaret ve kaç ardışık dönemdir sürdüğü. */
export interface Isaret extends YetkinlikIsareti {
  /** Bu dönem dahil, aynı türde kesintisiz işaretli dönem sayısı (en az 1). */
  ardisikDonem: number;
}

/** Aynı konu (düzey + ekip/katılımcı + yetkinlik) için anahtar. */
function konu(i: {
  duzey: Duzey;
  ekipId: string | null;
  katilimciId: string | null;
  yetkinlikId: string;
}): string {
  return [i.duzey, i.ekipId ?? "", i.katilimciId ?? "", i.yetkinlikId].join(
    "|",
  );
}

/**
 * Seçili (son) dönemin işaretleri, her biri kaç ardışık dönemdir aynı türde
 * işaretli olduğuyla. Araya işaretsiz ya da farklı türde bir dönem girerse
 * sayım orada durur.
 */
export function guncelIsaretler(g: IlerlemeGirdisi): Isaret[] {
  if (g.donemler.length === 0) return [];
  const sira = new Map(g.donemler.map((d, i) => [d, i]));
  const son = g.donemler.length - 1;
  // konu → dönem sırası → tür
  const gecmis = new Map<string, Map<number, IsaretTuru>>();
  for (const i of g.isaretler) {
    const s = sira.get(i.donem);
    if (s === undefined) continue;
    const k = konu(i);
    let m = gecmis.get(k);
    if (!m) gecmis.set(k, (m = new Map()));
    m.set(s, i.tur);
  }
  return g.isaretler
    .filter((i) => sira.get(i.donem) === son)
    .map((i) => {
      const m = gecmis.get(konu(i))!;
      let n = 0;
      for (let s = son; s >= 0 && m.get(s) === i.tur; s--) n++;
      return { ...i, ardisikDonem: n };
    });
}

export type TurFiltresi = "hepsi" | IsaretTuru;

const tr = new Intl.Collator("tr", { sensitivity: "base" });

function turaUyar(i: Isaret, f: TurFiltresi): boolean {
  return f === "hepsi" || i.tur === f;
}

/** Program düzeyi liste; tür filtresiyle daraltılır. Geriledi önce, sonra ada göre. */
export function programListesi(
  isaretler: readonly Isaret[],
  filtre: TurFiltresi = "hepsi",
): Isaret[] {
  return isaretler
    .filter((i) => i.duzey === "program" && turaUyar(i, filtre))
    .sort(
      (a, b) =>
        (a.tur === b.tur ? 0 : a.tur === "geriledi" ? -1 : 1) ||
        tr.compare(a.yetkinlikAdi, b.yetkinlikAdi),
    );
}

export interface Sayilar {
  ilerlemeYok: number;
  geriledi: number;
}

function say(liste: readonly Isaret[]): Sayilar {
  return {
    ilerlemeYok: liste.filter((i) => i.tur === "ilerleme_yok").length,
    geriledi: liste.filter((i) => i.tur === "geriledi").length,
  };
}

export interface EkipOzeti extends Sayilar {
  ekipId: string;
  ekipAdi: string;
}

/** Ekip listesi: her ekibin "ilerleme yok" ve "geriledi" sayısı, ada göre. */
export function ekipListesi(isaretler: readonly Isaret[]): EkipOzeti[] {
  const gruplar = new Map<string, Isaret[]>();
  for (const i of isaretler) {
    if (i.duzey !== "ekip" || i.ekipId === null) continue;
    const g = gruplar.get(i.ekipId);
    if (g) g.push(i);
    else gruplar.set(i.ekipId, [i]);
  }
  return [...gruplar.entries()]
    .map(([ekipId, g]) => ({
      ekipId,
      ekipAdi: g[0].ekipAdi ?? ekipId,
      ...say(g),
    }))
    .sort((a, b) => tr.compare(a.ekipAdi, b.ekipAdi));
}

/** Seçilen ekibin (ya da katılımcının) işaretli yetkinlikleri. */
export function kisininYaDaEkibinIsaretleri(
  isaretler: readonly Isaret[],
  secim:
    | { duzey: "ekip"; ekipId: string }
    | { duzey: "katilimci"; katilimciId: string },
  filtre: TurFiltresi = "hepsi",
): Isaret[] {
  return isaretler
    .filter(
      (i) =>
        i.duzey === secim.duzey &&
        turaUyar(i, filtre) &&
        (secim.duzey === "ekip"
          ? i.ekipId === secim.ekipId
          : i.katilimciId === secim.katilimciId),
    )
    .sort((a, b) => tr.compare(a.yetkinlikAdi, b.yetkinlikAdi));
}

/** Bir yetkinlikte ilerlemeyen bütün ekipler. */
export function yetkinlikteEkipler(
  isaretler: readonly Isaret[],
  yetkinlikId: string,
  filtre: TurFiltresi = "hepsi",
): Isaret[] {
  return isaretler
    .filter(
      (i) =>
        i.duzey === "ekip" &&
        i.yetkinlikId === yetkinlikId &&
        turaUyar(i, filtre),
    )
    .sort((a, b) => tr.compare(a.ekipAdi ?? "", b.ekipAdi ?? ""));
}

export interface KatilimciGrubu {
  ekipId: string | null;
  ekipAdi: string;
  katilimcilar: Isaret[];
}

/** Bir yetkinlikte ilerlemeyen katılımcılar, ekiplerine göre gruplu. */
export function yetkinlikteKatilimcilar(
  isaretler: readonly Isaret[],
  yetkinlikId: string,
  filtre: TurFiltresi = "hepsi",
): KatilimciGrubu[] {
  const gruplar = new Map<string, KatilimciGrubu>();
  for (const i of isaretler) {
    if (i.duzey !== "katilimci" || i.yetkinlikId !== yetkinlikId) continue;
    if (!turaUyar(i, filtre)) continue;
    const anahtar = i.ekipId ?? "";
    let g = gruplar.get(anahtar);
    if (!g)
      gruplar.set(
        anahtar,
        (g = {
          ekipId: i.ekipId,
          ekipAdi: i.ekipAdi ?? "Ekipsiz",
          katilimcilar: [],
        }),
      );
    g.katilimcilar.push(i);
  }
  return [...gruplar.values()]
    .map((g) => ({
      ...g,
      katilimcilar: g.katilimcilar.sort((a, b) =>
        tr.compare(a.katilimciAdi ?? "", b.katilimciAdi ?? ""),
      ),
    }))
    .sort((a, b) => tr.compare(a.ekipAdi, b.ekipAdi));
}

export interface KatilimciOzeti extends Sayilar {
  katilimciId: string;
  katilimciAdi: string;
  ekipAdi: string | null;
  /** İşaretli (iki türden) yetkinlik sayısı. */
  yetkinlikSayisi: number;
}

/**
 * Katılımcılar ve işaretli yetkinlik sayıları. `siralama` "sayi" ise birden
 * fazla yetkinlikte ilerlemeyenler üste gelir (çoktan aza), yoksa ada göre.
 */
export function katilimciListesi(
  isaretler: readonly Isaret[],
  siralama: "ad" | "sayi" = "ad",
): KatilimciOzeti[] {
  const gruplar = new Map<string, Isaret[]>();
  for (const i of isaretler) {
    if (i.duzey !== "katilimci" || i.katilimciId === null) continue;
    const g = gruplar.get(i.katilimciId);
    if (g) g.push(i);
    else gruplar.set(i.katilimciId, [i]);
  }
  const liste = [...gruplar.entries()].map(([katilimciId, g]) => ({
    katilimciId,
    katilimciAdi: g[0].katilimciAdi ?? katilimciId,
    ekipAdi: g[0].ekipAdi,
    yetkinlikSayisi: new Set(g.map((i) => i.yetkinlikId)).size,
    ...say(g),
  }));
  return liste.sort(
    (a, b) =>
      (siralama === "sayi" ? b.yetkinlikSayisi - a.yetkinlikSayisi : 0) ||
      tr.compare(a.katilimciAdi, b.katilimciAdi),
  );
}

export interface KirilimSatiri {
  degerlendirici: DegerlendiriciTuru;
  ad: string;
  /** null: o türde puan yok. */
  degisim: number | null;
  esik: number | null;
  /** Bu türde eşiğin altında mı (değişim < eşik). */
  esikAltinda: boolean;
}

/** Seçili işaretin değerlendirici türüne göre kırılımı, sabit sırada. */
export function degerlendiriciKirilimi(
  g: IlerlemeGirdisi,
  isaret: Isaret,
): KirilimSatiri[] {
  const k = konu(isaret);
  const satirlar = g.kirilim.filter(
    (d) => d.donem === isaret.donem && konu(d) === k,
  );
  return DEGERLENDIRICI_SIRASI.map((tur) => {
    const d = satirlar.find((s) => s.degerlendirici === tur);
    const degisim = d?.degisim ?? null;
    return {
      degerlendirici: tur,
      ad: DEGERLENDIRICI_ADLARI[tur],
      degisim,
      esik: d?.esik ?? null,
      esikAltinda: d !== undefined && degisim !== null && degisim < d.esik,
    };
  });
}

export interface GenelOzet {
  /** Herhangi bir düzeyde işaretli, birbirinden farklı yetkinlik sayısı. */
  yetkinlik: Sayilar;
  /** Bu durumda en az bir yetkinliği olan ekip sayısı. */
  ekip: Sayilar;
  /** Bu durumda en az bir yetkinliği olan katılımcı sayısı. */
  katilimci: Sayilar;
  /** Program, ekip ve katılımcı düzeyinde ayrı sayılar (işaret adedi). */
  duzeyler: Record<Duzey, Sayilar>;
}

function farkli(
  isaretler: readonly Isaret[],
  tur: IsaretTuru,
  anahtar: (i: Isaret) => string | null,
): number {
  return new Set(
    isaretler
      .filter((i) => i.tur === tur)
      .map(anahtar)
      .filter((a): a is string => a !== null),
  ).size;
}

/** Görünümün başındaki özet. */
export function genelOzet(isaretler: readonly Isaret[]): GenelOzet {
  const ikili = (anahtar: (i: Isaret) => string | null, liste = isaretler) => ({
    ilerlemeYok: farkli(liste, "ilerleme_yok", anahtar),
    geriledi: farkli(liste, "geriledi", anahtar),
  });
  return {
    yetkinlik: ikili((i) => i.yetkinlikId),
    ekip: ikili(
      (i) => i.ekipId,
      isaretler.filter((i) => i.duzey === "ekip"),
    ),
    katilimci: ikili(
      (i) => i.katilimciId,
      isaretler.filter((i) => i.duzey === "katilimci"),
    ),
    duzeyler: {
      program: say(isaretler.filter((i) => i.duzey === "program")),
      ekip: say(isaretler.filter((i) => i.duzey === "ekip")),
      katilimci: say(isaretler.filter((i) => i.duzey === "katilimci")),
    },
  };
}

/**
 * Panelin dönem seçimine (E5-T01) göre dönem sırası: seçili seçenek ve ondan
 * eski seçenekler, eskiden yeniye. Seçenekler en yeni üstte gelir
 * (donemSecenekleri); işaretlerin `donem` alanı seçeneğin anahtarıdır.
 * Seçili seçenek listede yoksa boş.
 */
export function karsilastirmaDonemleri(
  secenekler: readonly { anahtar: string }[],
  seciliAnahtar: string,
): string[] {
  const i = secenekler.findIndex((s) => s.anahtar === seciliAnahtar);
  if (i < 0) return [];
  return secenekler
    .slice(i)
    .map((s) => s.anahtar)
    .reverse();
}

/** İşaret ve kırılım verisi (E5-T06); gelene kadar null. */
export type IlerlemeVerisi = Pick<IlerlemeGirdisi, "isaretler" | "kirilim">;

export const ILERLEMEYEN_METINLERI = {
  baslik: "İlerlemeyen yetkinlikler",
  hicYok:
    "İşaretlenen yetkinlik yok. Seçili karşılaştırmada her yetkinlik eşiğin üstünde.",
  ardisik: (n: number) => (n > 1 ? `${n} dönemdir` : "Yalnızca son dönem"),
  veriYok: "İlerleme işaretleri henüz alınmadı.",
  puanYok: "Puan yok",
  esikAltinda: "Eşiğin altında",
  varsayilanEsik: "varsayılan eşik",
} as const;
