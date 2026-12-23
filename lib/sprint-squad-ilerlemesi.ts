import type { Gun } from "@/lib/devam";

// Squad bazında sprint ilerlemesi ve sonucu (Sprint ilerlemesi V1, Sprint
// sonucu V1; tuval "Program İzleme navigasyonu", 19 Aralık). İki ekran bu tek
// hesaptan okur.
//
// - İş = programın sprintlerinden birine eşli, aktif epic kartı
//   (izleme.tasks: üst görevi yok, sprint_id programın sprinti).
// - Plan (hafta g) = sprinti 1..g olan kartlar (birikimli).
// - Tamamlanan (hafta g) = durumu tamamlanan ve bitiş anı (Türkiye günü)
//   g. sprintin bitişinden sonra olmayan kartlar (birikimli).
// - Bitiş anı bilinmeyen tamamlanmış kart toplam tamamlanana girer, haftalara
//   girmez.
// - Sonradan tamamlanan = programın son sprintinden sonra biten; açık =
//   tamamlanmamış.
// - Geride: seçili haftada tamamlanan < plan × %90 (tasarımdaki kural).
// - Squad'ın hafta sayısı: kartı olan son sprintin sırası + 1 (squad seçimli
//   tasarım: squad'ların programı farklı uzunlukta; işi biten squad sonraki
//   haftalarda ekranda yer almaz). Kartı olmayan squad bütün haftalarda kalır.

/** Tasarımdaki eşik: seçili haftanın planının %90'ı. */
export const PLANDA_ESIGI = 0.9;

export interface SprintHaftasi {
  id: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

/** Şeritteki ad: "Sprint 3" → "İterasyon 3"; başka biçimdeki ad olduğu gibi. */
export const iterasyonAdi = (ad: string) =>
  ad.replace(/^sprint(?=\s*\d)\s*/i, "İterasyon ");

export interface SquadKarti {
  /** ortak.squads.app_id (izleme.tasks.team). */
  ekip: string | null;
  sprintId: number;
  tamamlandi: boolean;
  /** Bitiş anının Türkiye günü; bilinmiyorsa null. */
  bitisGunu: Gun | null;
}

export interface SquadGirdisi {
  id: number;
  ad: string;
  appId: string;
}

export interface SquadIlerlemesi {
  id: number;
  ad: string;
  toplam: number;
  /** Hafta başına birikimli plan. */
  plan: number[];
  /** Hafta başına birikimli tamamlanan. */
  tamamlanan: number[];
  /** Bugüne kadar tamamlanan (zamanı bilinmeyen dahil). */
  tamamlananToplam: number;
  /** Son sprintin bitişine kadar tamamlanan. */
  sprintSonu: number;
  sonradan: number;
  acik: number;
  /** Squad'ın program uzunluğu (hafta); kartı olan son sprint + 1. */
  haftaSayisi: number;
}

export function squadIlerlemesi(
  haftalar: readonly SprintHaftasi[],
  squadlar: readonly SquadGirdisi[],
  kartlar: readonly SquadKarti[],
): SquadIlerlemesi[] {
  const sira = new Map(haftalar.map((h, i) => [h.id, i]));
  const sonBitis = haftalar.at(-1)?.bitis ?? null;
  return squadlar.map((s) => {
    const plan = haftalar.map(() => 0);
    const tamamlanan = haftalar.map(() => 0);
    let toplam = 0;
    let tamamlananToplam = 0;
    let sprintSonu = 0;
    let sonradan = 0;
    let sonHafta = -1;
    for (const k of kartlar) {
      const i = sira.get(k.sprintId);
      if (k.ekip !== s.appId || i === undefined) continue;
      toplam++;
      sonHafta = Math.max(sonHafta, i);
      for (let g = i; g < haftalar.length; g++) plan[g]++;
      if (!k.tamamlandi) continue;
      tamamlananToplam++;
      if (k.bitisGunu === null) continue;
      haftalar.forEach((h, g) => {
        if (k.bitisGunu! <= h.bitis) tamamlanan[g]++;
      });
      if (sonBitis !== null && k.bitisGunu > sonBitis) sonradan++;
      else sprintSonu++;
    }
    return {
      id: s.id,
      ad: s.ad,
      toplam,
      plan,
      tamamlanan,
      tamamlananToplam,
      sprintSonu,
      sonradan,
      acik: toplam - tamamlananToplam,
      haftaSayisi: sonHafta >= 0 ? sonHafta + 1 : haftalar.length,
    };
  });
}

/** Seçili haftada geride mi (tamamlanan < plan × %90). Planı 0 olan geride değil. */
export function gerideMi(s: SquadIlerlemesi, hafta: number): boolean {
  return s.tamamlanan[hafta] < s.plan[hafta] * PLANDA_ESIGI;
}

/** Hafta g'nin artışı (birikimliden). */
export function haftalikArtis(seri: readonly number[], g: number): number {
  return seri[g] - (g > 0 ? seri[g - 1] : 0);
}

/** Varsayılan hafta: bugünü içeren sprint; yoksa başlamış son sprint; yoksa ilk. */
export function varsayilanHafta(
  haftalar: readonly SprintHaftasi[],
  bugun: Gun,
): number {
  const i = haftalar.findIndex((h) => h.baslangic <= bugun && bugun <= h.bitis);
  if (i >= 0) return i;
  const basladi = haftalar.filter((h) => h.baslangic <= bugun).length;
  return Math.max(0, basladi - 1);
}

/**
 * Ekranda gösterilen hafta sayısı: gelinen haftaya (`varsayilanHafta`) kadar.
 * Gelecek haftalar gösterilmez, başlayınca eklenir; programı biten squad'da
 * son haftasında durur.
 */
export function gorunenHafta(s: SquadIlerlemesi, gelinen: number): number {
  return Math.min(s.haftaSayisi, gelinen + 1);
}

/** Yüzde, tam sayıya yuvarlı; payda 0 ise null ("Veri yok"). */
export function yuzde(pay: number, payda: number): number | null {
  return payda > 0 ? Math.round((pay / payda) * 100) : null;
}
