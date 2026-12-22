import { z } from "zod";

// Katılımcı listesi · Genel profil (radar): eksenler kişinin 360°
// yetkinlikleridir (İletişim, Teknik derinlik…). Bu dosya pizle_360_v1'in
// yayımlanmış kişi satırlarından kişi başına dönem, yetkinlik ve puan
// listesi kurar. Puan 360'ın birleşik yetkinlik puanıdır (competency_score,
// 1–5): öz, akran ve mentor puanlarının dönemdeki ağırlıklarla ortalaması.
// 360 sistem dönemini squad başına açar; farklı squad'lardan kişiler
// karşılaştırılabilsin diye aynı sprintin dönemleri tek dönem sayılır.

export interface YetkinlikDonemi {
  id: string;
  baslik: string;
  /** Dönemin en son güncellenen satırı (ISO); en yeni dönem önde. */
  guncellenme: string;
  /** Yetkinlik adları, 360'taki sırasıyla (competency_id). */
  yetkinlikler: string[];
  /** Yetkinlik adı → birleşik puan (1–5); 360 puan vermediyse yok. */
  puanlar: Readonly<Record<string, number>>;
}

/** Kişi kimliği (ortak.users.id) → dönemleri, en yeni önde. */
export type KisiYetkinlikleri = Readonly<Record<string, YetkinlikDonemi[]>>;

export type YetkinlikVerisi =
  | { durum: "tamam"; kisiler: KisiYetkinlikleri }
  /** Kişi düzeyi 360 izni yok (degerlendirme_kisi_sonuc). */
  | { durum: "yetkisiz" }
  | { durum: "hata" };

export const ADSIZ_DONEM = "Adsız dönem";

/** 360 puan ölçeği. */
export const PUAN_OLCEGI = { min: 1, max: 5 } as const;

/** Puanın radardaki yeri: merkez 1, dış halka 5. */
export function radarOrani(puan: number): number {
  return (puan - PUAN_OLCEGI.min) / (PUAN_OLCEGI.max - PUAN_OLCEGI.min);
}

const kimlik = z.union([z.string(), z.number()]).transform(String);

const satirSemasi = z.object({
  period_id: kimlik,
  period_title: z.string().nullish(),
  period_source: z.string().nullish(),
  sprint_id: kimlik.nullish(),
  participant_id: kimlik,
  competency_id: kimlik.nullish(),
  competency_name: z.string().nullish(),
  competency_score: z.coerce
    .number()
    .min(PUAN_OLCEGI.min)
    .max(PUAN_OLCEGI.max)
    .nullish()
    .catch(null),
  source_updated_at: z.string(),
});

const sirala = new Intl.Collator("tr", { numeric: true }).compare;

/**
 * Satırları kişi ve döneme göre toplar. Şemaya uymayan ya da yetkinlik adı
 * olmayan satır atlanır; geçerli satır sayısı log için döner. Sprint dönemi
 * sprintin adını taşır (`sprintAdlari`); ad bilinmiyorsa 360'ın başlığını.
 * Sprintte birden çok değerlendirme varsa yetkinliğin en yeni puanı kalır.
 */
export function kisiYetkinlikleri(
  satirlar: readonly unknown[],
  sprintAdlari: ReadonlyMap<string, string> = new Map(),
): {
  kisiler: KisiYetkinlikleri;
  gecerli: number;
} {
  const kisiler = new Map<
    string,
    Map<
      string,
      Omit<YetkinlikDonemi, "yetkinlikler" | "puanlar"> & {
        sira: Map<string, { sira: string; puan: number | null; zaman: string }>;
      }
    >
  >();
  let gecerli = 0;
  for (const ham of satirlar) {
    const s = satirSemasi.safeParse(ham);
    if (!s.success || !s.data.competency_name?.trim()) continue;
    gecerli++;
    const v = s.data;
    const donemler = kisiler.get(v.participant_id) ?? new Map();
    const sprint = v.period_source === "system" ? v.sprint_id : null;
    const donemId = sprint ? `sprint-${sprint}` : v.period_id;
    const donem = donemler.get(donemId) ?? {
      id: donemId,
      baslik:
        (sprint && sprintAdlari.get(sprint)) ||
        v.period_title?.trim() ||
        ADSIZ_DONEM,
      guncellenme: v.source_updated_at,
      sira: new Map(),
    };
    if (v.source_updated_at > donem.guncellenme) {
      donem.guncellenme = v.source_updated_at;
    }
    const ad = v.competency_name!.trim();
    const onceki = donem.sira.get(ad);
    if (!onceki || v.source_updated_at > onceki.zaman) {
      donem.sira.set(ad, {
        sira: v.competency_id ?? ad,
        puan: v.competency_score ?? null,
        zaman: v.source_updated_at,
      });
    }
    donemler.set(donemId, donem);
    kisiler.set(v.participant_id, donemler);
  }
  const sonuc: Record<string, YetkinlikDonemi[]> = {};
  for (const [kisi, donemler] of kisiler) {
    sonuc[kisi] = [...donemler.values()]
      .map(({ sira, ...d }) => ({
        ...d,
        yetkinlikler: [...sira.entries()]
          .sort((a, b) => sirala(a[1].sira, b[1].sira))
          .map(([ad]) => ad),
        puanlar: Object.fromEntries(
          [...sira].flatMap(([ad, y]) =>
            y.puan === null ? [] : [[ad, y.puan]],
          ),
        ),
      }))
      .sort((a, b) => (a.guncellenme < b.guncellenme ? 1 : -1));
  }
  return { kisiler: sonuc, gecerli };
}

/** Grafikteki kişilerin dönemleri, birleşik; en yeni önde. */
export function ortakDonemler(
  kisiler: KisiYetkinlikleri,
  kimlikler: readonly string[],
): YetkinlikDonemi[] {
  const donemler = new Map<string, YetkinlikDonemi>();
  for (const id of kimlikler) {
    for (const d of kisiler[id] ?? []) {
      const onceki = donemler.get(d.id);
      if (!onceki || d.guncellenme > onceki.guncellenme) donemler.set(d.id, d);
    }
  }
  return [...donemler.values()].sort((a, b) =>
    a.guncellenme < b.guncellenme ? 1 : -1,
  );
}

/** Seçili dönemde grafikteki kişilerin yetkinlikleri (eksenler), birleşik. */
export function donemYetkinlikleri(
  kisiler: KisiYetkinlikleri,
  kimlikler: readonly string[],
  donemId: string,
): string[] {
  const adlar: string[] = [];
  for (const id of kimlikler) {
    const d = kisiler[id]?.find((x) => x.id === donemId);
    for (const ad of d?.yetkinlikler ?? []) {
      if (!adlar.includes(ad)) adlar.push(ad);
    }
  }
  return adlar;
}

/** Kişinin seçili dönemdeki puanları, eksen sırasıyla; puanı yoksa null. */
export function donemPuanlari(
  kisiler: KisiYetkinlikleri,
  kisiId: string,
  donemId: string,
  eksenler: readonly string[],
): (number | null)[] {
  const puanlar = kisiler[kisiId]?.find((d) => d.id === donemId)?.puanlar;
  return eksenler.map((ad) => puanlar?.[ad] ?? null);
}
