import { z } from "zod";

// Katılımcı listesi · Genel profil (radar): eksenler kişinin 360°
// yetkinlikleridir (İletişim, Teknik derinlik…). Bu dosya pizle_360_v1'in
// yayımlanmış kişi satırlarından kişi başına dönem ve yetkinlik adı listesi
// kurar. Puan yok: PO puan türüne henüz karar vermedi; şekil "Puan
// bekleniyor" der.

export interface YetkinlikDonemi {
  id: string;
  baslik: string;
  /** Dönemin en son güncellenen satırı (ISO); en yeni dönem önde. */
  guncellenme: string;
  /** Yetkinlik adları, 360'taki sırasıyla (competency_id). */
  yetkinlikler: string[];
}

/** Kişi kimliği (ortak.users.id) → dönemleri, en yeni önde. */
export type KisiYetkinlikleri = Readonly<Record<string, YetkinlikDonemi[]>>;

export type YetkinlikVerisi =
  | { durum: "tamam"; kisiler: KisiYetkinlikleri }
  /** Kişi düzeyi 360 izni yok (degerlendirme_kisi_sonuc). */
  | { durum: "yetkisiz" }
  | { durum: "hata" };

export const ADSIZ_DONEM = "Adsız dönem";

const kimlik = z.union([z.string(), z.number()]).transform(String);

const satirSemasi = z.object({
  period_id: kimlik,
  period_title: z.string().nullish(),
  participant_id: kimlik,
  competency_id: kimlik.nullish(),
  competency_name: z.string().nullish(),
  source_updated_at: z.string(),
});

const sirala = new Intl.Collator("tr", { numeric: true }).compare;

/**
 * Satırları kişi ve döneme göre toplar. Şemaya uymayan ya da yetkinlik adı
 * olmayan satır atlanır; geçerli satır sayısı log için döner.
 */
export function kisiYetkinlikleri(satirlar: readonly unknown[]): {
  kisiler: KisiYetkinlikleri;
  gecerli: number;
} {
  const kisiler = new Map<
    string,
    Map<string, YetkinlikDonemi & { sira: Map<string, string> }>
  >();
  let gecerli = 0;
  for (const ham of satirlar) {
    const s = satirSemasi.safeParse(ham);
    if (!s.success || !s.data.competency_name?.trim()) continue;
    gecerli++;
    const v = s.data;
    const donemler = kisiler.get(v.participant_id) ?? new Map();
    const donem = donemler.get(v.period_id) ?? {
      id: v.period_id,
      baslik: v.period_title?.trim() || ADSIZ_DONEM,
      guncellenme: v.source_updated_at,
      yetkinlikler: [],
      sira: new Map<string, string>(),
    };
    if (v.source_updated_at > donem.guncellenme) {
      donem.guncellenme = v.source_updated_at;
    }
    const ad = v.competency_name!.trim();
    if (!donem.sira.has(ad)) donem.sira.set(ad, v.competency_id ?? ad);
    donemler.set(v.period_id, donem);
    kisiler.set(v.participant_id, donemler);
  }
  const sonuc: Record<string, YetkinlikDonemi[]> = {};
  for (const [kisi, donemler] of kisiler) {
    sonuc[kisi] = [...donemler.values()]
      .map(({ sira, ...d }) => ({
        ...d,
        yetkinlikler: [...sira.entries()]
          .sort((a, b) => sirala(a[1], b[1]))
          .map(([ad]) => ad),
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
