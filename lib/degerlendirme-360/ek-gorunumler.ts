import { z } from "zod";

import { kimlik } from "@/lib/dogrulama";

import {
  AKRAN_TURU,
  akranSayisiEsikAltinda,
  type AkranSayimi,
} from "./akran-esigi";

// 360'ın dv#203 ile gelen görünümleri (T-3.3; sözleşme divizyon-veri
// docs/izleme/pizle_360_v1-sozlesme.md Rev. 18). Saf mantık; okuma okuma.ts'te.
//
//   - pizle_360_tur_v1: değerlendirici rolüne göre yetkinlik puanı ve seviyesi.
//     Seviye yalnız 360'ın rol seviyesinden; boşsa boş gösterilir, hesaplanmaz.
//   - pizle_360_metin_v1: açık uçlu metinler (yalnız Direktörlük).
//   - pizle_360_oz_farki_v1: öz değerlendirme farkı, kör nokta / gizli güç.
//   - pizle_360_iliski_v1: ortalama ve yetkinlik puanları (kim kime; eşik yok).
//
// Akran eşiği (PO 10 Aralık 01:26 ve 20:37): eşik altında yalnız akran puanı,
// genel puan, akran metinleri ve onları açığa çıkarabilecek etiket ve farklar
// boş; öz, mentor ve program yürütücüsü görünür; katılımcı satırı düşmez.

// Görünüm eksik değeri null döner.
const secimli = <T extends z.ZodType>(sema: T) =>
  z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    sema.optional(),
  );
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);
const sayi = () => z.coerce.number();
const metin = () => z.string();

export const turSemasi = z.object({
  period_id: zorunlu(kimlik()),
  participant_id: zorunlu(kimlik()),
  competency_id: zorunlu(z.union([z.string(), z.number()])),
  rater_type: zorunlu(metin()),
  score: secimli(sayi()),
  level_label: secimli(metin()),
  level_rank: secimli(sayi()),
});

export const metinSemasi = z.object({
  period_id: zorunlu(kimlik()),
  ratee_id: zorunlu(kimlik()),
  rater_type: zorunlu(metin()),
  competency_id: secimli(z.union([z.string(), z.number()])),
  question_body: secimli(metin()),
  text_answer: secimli(metin()),
  peer_hidden: secimli(z.boolean()),
});

export const ozFarkiSemasi = z.object({
  period_id: zorunlu(kimlik()),
  participant_id: zorunlu(kimlik()),
  competency_id: zorunlu(z.union([z.string(), z.number()])),
  self_score: secimli(sayi()),
  peer_score: secimli(sayi()),
  mentor_score: secimli(sayi()),
  comparison_score: secimli(sayi()),
  self_gap: secimli(sayi()),
  self_gap_label: secimli(metin()),
  peer_rater_count: secimli(sayi()),
  peer_hidden: secimli(z.boolean()),
});

/** competency_scores jsonb'sinin bir öğesi. */
const yetkinlikPuaniSemasi = z.object({
  competency_id: z.union([z.string(), z.number()]),
  score: z.coerce.number().nullable().optional(),
  answer_count: z.coerce.number().nullable().optional(),
});
export const yetkinlikPuanlariSemasi = secimli(z.array(yetkinlikPuaniSemasi));

export type TurSatiri = z.infer<typeof turSemasi>;
export type MetinHamSatiri = z.infer<typeof metinSemasi>;
export type OzFarkiHamSatiri = z.infer<typeof ozFarkiSemasi>;

/** Kör nokta / gizli güç etiketleri (self_gap_label). */
export const FARK_ETIKETLERI: Readonly<Record<string, string>> = {
  blind_spot: "Kör nokta",
  hidden_strength: "Gizli güç",
};

export interface RolSeviyeSatiri {
  /** E5-T03: katılımcı detayında süzmek için. */
  katilimciId: string;
  katilimci: string;
  yetkinlik: string;
  rol: string;
  /** Eşik altında akran satırında boş. */
  puan: number | null;
  /** 360'ın rol seviyesi; vermezse ya da eşik altında akran satırında boş. */
  seviye: string | null;
  /** Seviyenin roldeki sırası (1 = en düşük); seviye boşsa boş. */
  seviyeSirasi: number | null;
}

export interface MetinSatiri {
  /** E5-T03: katılımcı detayında süzmek için. */
  katilimciId: string;
  katilimci: string;
  rol: string;
  yetkinlik: string;
  soru: string;
  /** Akran eşiği altında boş (peer_hidden ya da akran sayısı < 3). */
  metin: string | null;
  /** E5-T03: metin akran eşiği yüzünden boş. */
  gizli: boolean;
}

export interface OzFarkiSatiri {
  /** E5-T03: katılımcı detayında süzmek için. */
  katilimciId: string;
  katilimci: string;
  yetkinlik: string;
  oz: number | null;
  akran: number | null;
  mentor: number | null;
  karsilastirma: number | null;
  fark: number | null;
  etiket: string | null;
  /** Eşik altında akran puanı, karşılaştırma, fark ve etiket boş. */
  gizli: boolean;
}

export interface YetkinlikPuani {
  yetkinlik: string;
  puan: number | null;
  yanitSayisi: number | null;
}

export interface Adlar {
  kisi: (id: string) => string;
  yetkinlik: (id: string | number | undefined) => string;
  rol: (tur: string) => string;
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

export function rolSeviyeleri(
  satirlar: readonly TurSatiri[],
  adlar: Adlar,
  sayim: AkranSayimi,
): RolSeviyeSatiri[] {
  return satirlar
    .map((s) => {
      // Bu görünümün eşiği uyguladığı sözleşmede yazmıyor; ilişki satırından
      // sayılır (akran puanı dolu gelse de eşik altında boş).
      const gizli =
        s.rater_type === AKRAN_TURU &&
        akranSayisiEsikAltinda(s.period_id, s.participant_id, sayim);
      return {
        katilimciId: s.participant_id,
        katilimci: adlar.kisi(s.participant_id),
        yetkinlik: adlar.yetkinlik(s.competency_id),
        rol: adlar.rol(s.rater_type),
        puan: gizli ? null : (s.score ?? null),
        seviye: gizli ? null : (s.level_label ?? null),
        seviyeSirasi: gizli ? null : (s.level_rank ?? null),
      };
    })
    .sort(
      (a, b) =>
        tr(a.katilimci, b.katilimci) ||
        tr(a.yetkinlik, b.yetkinlik) ||
        tr(a.rol, b.rol),
    );
}

export function metinler(
  satirlar: readonly MetinHamSatiri[],
  adlar: Adlar,
  sayim: AkranSayimi,
): MetinSatiri[] {
  return satirlar
    .map((s) => {
      const akran = s.rater_type === AKRAN_TURU;
      const gizli =
        akran &&
        (s.peer_hidden === true ||
          akranSayisiEsikAltinda(s.period_id, s.ratee_id, sayim));
      return {
        katilimciId: s.ratee_id,
        katilimci: adlar.kisi(s.ratee_id),
        rol: adlar.rol(s.rater_type),
        yetkinlik:
          s.competency_id === undefined
            ? "Genel"
            : adlar.yetkinlik(s.competency_id),
        soru: s.question_body ?? "—",
        metin: gizli ? null : (s.text_answer ?? null),
        gizli,
      };
    })
    .sort(
      (a, b) =>
        tr(a.katilimci, b.katilimci) ||
        tr(a.yetkinlik, b.yetkinlik) ||
        tr(a.rol, b.rol),
    );
}

export function ozFarklari(
  satirlar: readonly OzFarkiHamSatiri[],
  adlar: Adlar,
  sayim: AkranSayimi,
): OzFarkiSatiri[] {
  return satirlar
    .map((s) => {
      const gizli =
        s.peer_hidden === true ||
        akranSayisiEsikAltinda(s.period_id, s.participant_id, sayim);
      return {
        katilimciId: s.participant_id,
        katilimci: adlar.kisi(s.participant_id),
        yetkinlik: adlar.yetkinlik(s.competency_id),
        oz: s.self_score ?? null,
        mentor: s.mentor_score ?? null,
        akran: gizli ? null : (s.peer_score ?? null),
        karsilastirma: gizli ? null : (s.comparison_score ?? null),
        fark: gizli ? null : (s.self_gap ?? null),
        etiket:
          gizli || !s.self_gap_label
            ? null
            : (FARK_ETIKETLERI[s.self_gap_label] ?? s.self_gap_label),
        gizli,
      };
    })
    .sort(
      (a, b) => tr(a.katilimci, b.katilimci) || tr(a.yetkinlik, b.yetkinlik),
    );
}

/** competency_scores'u ada çevirir; eşik yok (kim kime, PO 20:37). */
export function yetkinlikPuanlari(
  ham: readonly z.infer<typeof yetkinlikPuaniSemasi>[] | undefined,
  adlar: Adlar,
): YetkinlikPuani[] {
  return (ham ?? [])
    .map((p) => ({
      yetkinlik: adlar.yetkinlik(p.competency_id),
      puan: p.score ?? null,
      yanitSayisi: p.answer_count ?? null,
    }))
    .sort((a, b) => tr(a.yetkinlik, b.yetkinlik));
}
