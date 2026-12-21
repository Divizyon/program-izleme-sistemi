import { durumSiniflandir, type Durum } from "@/lib/durum";
import type { EkipDurumu } from "@/lib/ekip-durumu";
import { gelisimOrtalamalari, type GelisimSatiri } from "@/lib/gelisim-sutunu";
import type { IlerlemeVerisi, IsaretTuru } from "@/lib/ilerleme-isareti";
import type { Sprint } from "@/lib/program-secimi";
import { puanDegisimiMetni, type PuanDegisimi } from "@/lib/seviye-degisimi";

// Program İlerlemesi · dikkat işaretleri ve önceki sprinte göre değişim
// E6-T05 (F6.2 AC-01, AC-02, AC-03). Kural: docs/kurallar/dikkat-isaretleri.md.
//
// Epic 6 yeni eşik tanımlamaz; ekipler öteki epiclerin hazır durumlarıyla
// işaretlenir:
//   - Katılım (Epic 2): ekibin sprint oranı kritik eşiğe göre Kritik ise
//     (lib/durum.ts · durumSiniflandir, eşik T-25.1). Sınırda bu kartta
//     işaretlenmez; Epic 7'de ele alınacak (13 Aralık). İşaretlenen durumlar
//     tek listede: ISARETLENEN_KATILIM_DURUMLARI.
//   - Üretim (Epic 3): ekip listesinin durumu Geride ise. Durum yalnız aktif
//     sprintte hesaplanır (E6-T02); geçmiş sprintte üretim işareti olmaz.
//   - Gelişim (Epic 5): E5-T06'nın ekip düzeyi işaretleri. En az bir
//     yetkinlikte "ilerleme yok" ya da "geriledi" varsa işaret; nedende
//     hangisi ve kaç yetkinlik (Selçuk, 13 Aralık). Aktif sprintte son
//     yayımlanmış döneme göre konur.
//
// Gelişim değişimi (AC-03): 360'ın genel dönem puanına dayalı ekip
// ortalamasının seçili sprintle önceki sprint arasındaki farkı, T-3.4'ün
// kuralıyla (lib/seviye-degisimi.ts · PuanDegisimi): iki değer yan yana ve
// farkı; yeniden hesap yok. Önceki sprintte sonuç yoksa "Veri eksik".
// Katılım ve üretimde değişim gösterilmez (Selçuk, 13 Aralık).
//
// Eşleme (Selçuk, 13 Aralık): E5-T06 ekibi adla, dönemi 360 dönem anahtarıyla
// verir. Ekip adı ortak.squads adına birebir (baştaki ve sondaki boşluk
// hariç), dönem sprinte pizle_360_donem_v1.sprint_id ile eşlenir. Eşleşmeyen
// ekip ya da dönem işaretsiz kalır ve sayısı döner (ekran loglar); tahmine
// dayalı eşleme yapılmaz.
//
// Ekran toplu veridir: işaretlerde katılımcı adı ya da kimliği yoktur.

/** Katılımda işaretlenen durumlar. Sınırda Epic 7'de (13 Aralık). */
export const ISARETLENEN_KATILIM_DURUMLARI: ReadonlySet<Durum> = new Set([
  "kritik",
]);

export const VERI_EKSIK = "Veri eksik";

/** Gelişim işaretinin verisi gelene kadar ekranda (E5-T07'deki yöntem). */
export const GELISIM_ISARETI_VERI_YOK =
  "Gelişim işareti için 360 verisi henüz yok.";

export type DikkatSutunu = "katilim" | "uretim" | "gelisim";

export const DIKKAT_SUTUN_ADLARI: Record<DikkatSutunu, string> = {
  katilim: "Katılım",
  uretim: "Üretim",
  gelisim: "Gelişim",
};

export interface DikkatNedeni {
  sutun: DikkatSutunu;
  /** Ekranda: "Katılım: Kritik", "Gelişim: 2 yetkinlikte ilerleme yok". */
  metin: string;
}

/** Katılım nedeni: oran yoksa (sprintte etkinlik yok) işaret yok. */
export function katilimNedeni(
  oran: number | null,
  esik: number,
): DikkatNedeni | null {
  const durum = durumSiniflandir(oran, esik);
  if (durum === null || !ISARETLENEN_KATILIM_DURUMLARI.has(durum)) return null;
  return {
    sutun: "katilim",
    metin: `Katılım: ${durum === "kritik" ? "Kritik" : "Sınırda"}`,
  };
}

/** Üretim nedeni: ekip listesinin durumu Geride ise. */
export function uretimNedeni(durum: EkipDurumu | null): DikkatNedeni | null {
  return durum?.durum === "geride"
    ? { sutun: "uretim", metin: "Üretim: Geride" }
    : null;
}

/** Ekibin hedef dönemdeki işaretli yetkinlik sayıları. */
export interface GelisimSayimi {
  ilerlemeYok: number;
  geriledi: number;
}

/** Gelişim nedeni: en az bir yetkinlikte ilerleme yok ya da geriledi. */
export function gelisimNedeni(
  sayim: GelisimSayimi | undefined,
): DikkatNedeni | null {
  if (!sayim || sayim.ilerlemeYok + sayim.geriledi === 0) return null;
  const parcalar: string[] = [];
  if (sayim.geriledi > 0) {
    parcalar.push(`${sayim.geriledi} yetkinlikte geriledi`);
  }
  if (sayim.ilerlemeYok > 0) {
    parcalar.push(`${sayim.ilerlemeYok} yetkinlikte ilerleme yok`);
  }
  return { sutun: "gelisim", metin: `Gelişim: ${parcalar.join(", ")}` };
}

/**
 * E5-T06'nın dönem anahtarının sprinti: "sprint:<id>:<kaynak>" doğrudan,
 * "donem:<360 dönem kimliği>" pizle_360_donem_v1.sprint_id ile. Bulunamazsa
 * null (eşleşmeyen dönem).
 */
export function donemSprinti(
  anahtar: string,
  donemSprintleri: ReadonlyMap<string, number>,
): number | null {
  const sprint = /^sprint:([1-9]\d*):/.exec(anahtar);
  if (sprint) return Number(sprint[1]);
  const donem = /^donem:(.+)$/.exec(anahtar);
  if (donem) return donemSprintleri.get(donem[1]) ?? null;
  return null;
}

/** 360 satırlarından dönem kimliği → sprint (sprinti olmayan dönem yok). */
export function donemSprintHaritasi(
  satirlar: readonly GelisimSatiri[],
): Map<string, number> {
  const harita = new Map<string, number>();
  for (const s of satirlar) {
    if (s.sprint_id !== undefined) harita.set(s.period_id, s.sprint_id);
  }
  return harita;
}

export interface EkipGelisimIsaretleri {
  /** Ekip kimliği (ortak.squads.id) → işaretli yetkinlik sayıları. */
  sayimlar: Map<number, GelisimSayimi>;
  /** Eşleşmeyen ekip adları ve dönem anahtarları (tekil); ekran loglar. */
  eslesmeyen: { ekip: number; donem: number };
}

/**
 * Hedef sprintteki ekip düzeyi işaretler, ekip kimliğine göre. Bir yetkinlik
 * iki kaynaktan (iki dönem arası, dönem içi envanter) işaretlenmişse bir kez
 * sayılır; geriledi ilerleme yoktan ağır basar.
 */
export function ekipGelisimIsaretleri(
  veri: IlerlemeVerisi,
  hedefSprintId: number | null,
  ekipler: readonly { id: number; ad: string }[],
  donemSprintleri: ReadonlyMap<string, number>,
): EkipGelisimIsaretleri {
  const ekipKimlikleri = new Map(ekipler.map((e) => [e.ad.trim(), e.id]));
  const eslesmeyenEkip = new Set<string>();
  const eslesmeyenDonem = new Set<string>();
  const yetkinlikler = new Map<number, Map<string, IsaretTuru>>();

  for (const i of veri.isaretler) {
    if (i.duzey !== "ekip") continue;
    const sprintId = donemSprinti(i.donem, donemSprintleri);
    if (sprintId === null) {
      eslesmeyenDonem.add(i.donem);
      continue;
    }
    if (sprintId !== hedefSprintId) continue;
    const ad = (i.ekipAdi ?? i.ekipId ?? "").trim();
    const ekipId = ekipKimlikleri.get(ad);
    if (ekipId === undefined) {
      eslesmeyenEkip.add(ad);
      continue;
    }
    const ekibin = yetkinlikler.get(ekipId) ?? new Map<string, IsaretTuru>();
    if (ekibin.get(i.yetkinlikId) !== "geriledi") {
      ekibin.set(i.yetkinlikId, i.tur);
    }
    yetkinlikler.set(ekipId, ekibin);
  }

  const sayimlar = new Map<number, GelisimSayimi>();
  for (const [ekipId, turler] of yetkinlikler) {
    const sayim = { ilerlemeYok: 0, geriledi: 0 };
    for (const tur of turler.values()) {
      if (tur === "geriledi") sayim.geriledi++;
      else sayim.ilerlemeYok++;
    }
    sayimlar.set(ekipId, sayim);
  }
  return {
    sayimlar,
    eslesmeyen: { ekip: eslesmeyenEkip.size, donem: eslesmeyenDonem.size },
  };
}

/** Programda seçili sprintten hemen önce başlayan sprint; yoksa null. */
export function oncekiSprint(
  sprintler: readonly Sprint[],
  sprint: Sprint,
): Sprint | null {
  let onceki: Sprint | null = null;
  for (const s of sprintler) {
    if (s.baslangic >= sprint.baslangic || s.id === sprint.id) continue;
    if (
      onceki === null ||
      s.baslangic > onceki.baslangic ||
      (s.baslangic === onceki.baslangic && s.id > onceki.id)
    ) {
      onceki = s;
    }
  }
  return onceki;
}

/**
 * Gelişim işaretinin sprinti. Aktif değilse seçili sprint. Aktif sprintte
 * 360 henüz kapanmadığı için son yayımlanmış dönemin sprinti: seçili
 * sprintten önce başlamış sprintlerin yayımlanmış satırlarından en son
 * yayımlananı. Yoksa null (işaret konmaz).
 */
export function gelisimIsaretSprinti(
  sprint: Sprint,
  aktifSprintMi: boolean,
  sprintler: readonly Sprint[],
  satirlar: readonly GelisimSatiri[],
): number | null {
  if (!aktifSprintMi) return sprint.id;
  const onceki = new Set(
    sprintler.filter((s) => s.baslangic < sprint.baslangic).map((s) => s.id),
  );
  let enSon: GelisimSatiri | null = null;
  for (const s of satirlar) {
    if (s.sprint_id === undefined || !onceki.has(s.sprint_id)) continue;
    const t = s.published_at ? Date.parse(s.published_at) : -Infinity;
    const e = enSon?.published_at ? Date.parse(enSon.published_at) : -Infinity;
    if (enSon === null || t > e) enSon = s;
  }
  return enSon?.sprint_id ?? null;
}

export type GelisimDegisimi =
  /** Seçili sprintte değer yok: değişim gösterilmez. */
  | { durum: "yok" }
  /** Önceki sprint ya da onun değeri yok (AC-03). */
  | { durum: "veri_eksik"; metin: typeof VERI_EKSIK }
  | { durum: "var"; puan: PuanDegisimi; metin: string };

/**
 * Önceki sprinte göre gelişim değişimi, T-3.4'ün kuralıyla: iki değer yan
 * yana ve farkı ("3,5 → 3,75 (+0,25)"). 360'ın değerleri yuvarlanmaz.
 */
export function gelisimDegisimi(
  simdiki: number | null,
  onceki: number | null,
): GelisimDegisimi {
  if (simdiki === null) return { durum: "yok" };
  if (onceki === null) return { durum: "veri_eksik", metin: VERI_EKSIK };
  const puan: PuanDegisimi = {
    ilk: onceki,
    son: simdiki,
    fark: simdiki - onceki,
  };
  return { durum: "var", puan, metin: puanDegisimiMetni(puan) };
}

/** Seçili ve önceki sprintin ortalamaları ve değişim, ekip başına. */
export function gelisimDegisimleri(
  satirlar: readonly GelisimSatiri[],
  sprintId: number,
  oncekiSprintId: number | null,
): (ekipId: number) => GelisimDegisimi {
  const simdiki = gelisimOrtalamalari(satirlar, sprintId);
  const onceki = gelisimOrtalamalari(satirlar, oncekiSprintId);
  return (ekipId) =>
    gelisimDegisimi(simdiki.get(ekipId) ?? null, onceki.get(ekipId) ?? null);
}

/**
 * İşaretli ekipler üstte (AC-02); iki grup içinde gelen sıra (ada göre)
 * korunur.
 */
export function isaretlilerUstte<T extends { id: number }>(
  satirlar: readonly T[],
  nedenler: ReadonlyMap<number, readonly DikkatNedeni[]>,
): T[] {
  const isaretli = (s: T) => (nedenler.get(s.id)?.length ?? 0) > 0;
  return [
    ...satirlar.filter(isaretli),
    ...satirlar.filter((s) => !isaretli(s)),
  ];
}
