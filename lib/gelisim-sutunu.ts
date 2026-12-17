import { z } from "zod";

import {
  dogrula,
  kimlik,
  zorunluMetin,
  type DogrulamaHatasi,
  type HataKodu,
} from "@/lib/dogrulama";
import {
  loguDene,
  okumaSonucunuKaydet,
  okumaHatasiKaydi,
  type OkumaHatasiKaydi,
} from "@/lib/okuma-logu";

// Program İlerlemesi ekranının Gelişim sütunu · E6-T03 (F6.1)
//
// Her ekip için 360'ın hazır verdiği, genel dönem puanına dayalı ekip
// ortalaması gösterilir. Ortalamayı 360 hesaplar (eksik puan paydaya girmez,
// akran eşiği altındaki katılımcı ortalamaya girmez, ekip dönem açılışındaki
// ekiptir); Program İzleme hesap yapmaz, yuvarlamaz.
//
// Kaynak: deg360.pizle_360_donem_v1.sprint_average_score (dönem × ekip).
// Sözleşme: divizyon-veri docs/izleme/pizle_360_v1-sozlesme.md §5.7 ve
// docs/izleme/pizle_360_donem_v1.md. Kural: docs/kurallar/gelisim-sutunu.md.
//
// Bu dosya saf mantıktır: satır doğrulama, yayımlanmış dönem süzgeci, sprint ×
// ekip eşlemesi ve hücre metni. Veritabanı işleri
// lib/supabase/gelisim-deposu.ts'te (server-only, service_role).

export const GELISIM_SEMASI = "deg360";
export const GELISIM_GORUNUMU = "pizle_360_donem_v1";

/** import_log'da kaynak adı: 360 okumasıyla aynı (degerlendirme). */
export const GELISIM_KAYNAGI = "degerlendirme";

/**
 * Sorguda seçilen kolonlar. Toplam ve geçerli puan sayısı E8-T03'ün program
 * ortalaması için (lib/program-gelisim-ortalamasi.ts); ekip düzeyindedir.
 */
export const GELISIM_KOLONLARI = [
  "period_id",
  "sprint_id",
  "team_id",
  "result_status",
  "published_at",
  "sprint_average_score",
  "sprint_total_score",
  "scored_count",
  "source_updated_at",
] as const;

/** Yalnızca yayımlanmış dönem gösterilir; onaylı ama yayımlanmamış görünmez. */
export const YAYIMLANMIS = "published";

/** Ortalama yoksa (aktif sprint, yayımlanmamış ya da geçerli puan yok). */
export const VERI_YOK = "Veri yok";

const eksikYaDa = (kod: HataKodu) => (s: { input?: unknown }) =>
  s.input === undefined ? "E01" : kod;

const bosuAt = (d: unknown) => (d === null || d === "" ? undefined : d);

/** bigint kimlik: PostgREST sayı ya da büyük değerde metin dönebilir. */
const tamSayi = () =>
  z.union(
    [
      z.number().int().positive(),
      z
        .string()
        .regex(/^[1-9]\d*$/)
        .transform(Number),
    ],
    { error: eksikYaDa("E02") },
  );

/** numeric: PostgREST sayı ya da metin dönebilir; sayı değilse E02. */
const ondalik = () =>
  z.union(
    [
      z.number().refine(Number.isFinite),
      z
        .string()
        .regex(/^-?\d+(\.\d+)?$/)
        .transform(Number),
    ],
    { error: eksikYaDa("E02") },
  );

/** timestamptz metni; okunamayan zaman E02. */
const zaman = () =>
  zorunluMetin().refine((m) => !Number.isNaN(Date.parse(m)), {
    error: "E02",
  });

/** pizle_360_donem_v1'in bir satırı (ekranın kullandığı kolonlar). */
export const gelisimSatiriSemasi = z.object({
  period_id: z.preprocess(bosuAt, kimlik()),
  /** Aktarılan eski dönemde boş olabilir; sprinti olmayan dönem eşlenmez. */
  sprint_id: z.preprocess(bosuAt, tamSayi().optional()),
  team_id: z.preprocess(bosuAt, tamSayi()),
  result_status: z.preprocess(bosuAt, zorunluMetin()),
  published_at: z.preprocess(bosuAt, zaman().optional()),
  /** Geçerli puan yoksa 360 boş verir. */
  sprint_average_score: z.preprocess(bosuAt, ondalik().optional()),
  /** Geçerli genel dönem puanlarının toplamı; geçerli puan yoksa boş. */
  sprint_total_score: z.preprocess(bosuAt, ondalik().optional()),
  /** Geçerli puanı olan katılımcı sayısı. */
  scored_count: z.preprocess(bosuAt, ondalik().optional()),
  /** Sonucun içeriğinin en son değiştiği an (Rev. 19); Özet kartının zamanı. */
  source_updated_at: z.preprocess(bosuAt, zaman().optional()),
});

export type GelisimSatiri = z.infer<typeof gelisimSatiriSemasi>;

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface GelisimOkumaHatasi extends DogrulamaHatasi {
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Satırları doğrular. Geçersiz satır sabit hata koduyla rapora girer ve
 * atlanır; diğer satırlar okunmaya devam eder.
 */
export function satirlariDogrula(ham: readonly unknown[]): {
  satirlar: GelisimSatiri[];
  hatalar: GelisimOkumaHatasi[];
} {
  const satirlar: GelisimSatiri[] = [];
  const hatalar: GelisimOkumaHatasi[] = [];
  ham.forEach((girdi, i) => {
    const sonuc = dogrula(gelisimSatiriSemasi, girdi);
    if (sonuc.basarili) satirlar.push(sonuc.veri);
    else for (const h of sonuc.hatalar) hatalar.push({ ...h, sira: i + 1 });
  });
  return { satirlar, hatalar };
}

/** Ekip kimliği (ortak.squads.id) → ekip ortalaması; ortalama yoksa null. */
export type GelisimOrtalamalari = ReadonlyMap<number, number | null>;

function dahaYeni(a: GelisimSatiri, b: GelisimSatiri): boolean {
  const ta = a.published_at ? Date.parse(a.published_at) : -Infinity;
  const tb = b.published_at ? Date.parse(b.published_at) : -Infinity;
  if (ta !== tb) return ta > tb;
  return a.period_id > b.period_id;
}

/**
 * Seçili sprintte her ekibin ortalaması.
 *   - Yalnızca yayımlanmış dönem; yayından kaldırılan dönem görünümden ya da
 *     bu süzgeçten düşer, ekranda "Veri yok" olur.
 *   - Dönem sprint + ekip başınadır. Aynı sprint ve ekipte birden çok
 *     yayımlanmış dönem gelirse en son yayımlanan alınır.
 *   - sprintId null ise (seçili sprint yok) hiçbir ekip eşlenmez.
 */
export function gelisimOrtalamalari(
  satirlar: readonly GelisimSatiri[],
  sprintId: number | null,
): GelisimOrtalamalari {
  if (sprintId === null) return new Map();
  const secilen = new Map<number, GelisimSatiri>();
  for (const s of satirlar) {
    if (s.result_status !== YAYIMLANMIS || s.sprint_id !== sprintId) continue;
    const onceki = secilen.get(s.team_id);
    if (!onceki || dahaYeni(s, onceki)) secilen.set(s.team_id, s);
  }
  return new Map(
    [...secilen].map(([ekip, s]) => [ekip, s.sprint_average_score ?? null]),
  );
}

const puanBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 20,
});

/**
 * Hücre metni: 360'ın verdiği ortalama olduğu gibi (yuvarlanmaz, ölçek 1–5,
 * harf notu yok); ortalama yoksa "Veri yok".
 */
export function gelisimHucresi(
  ortalamalar: GelisimOrtalamalari,
  ekipId: number,
): string {
  const ortalama = ortalamalar.get(ekipId) ?? null;
  return ortalama === null ? VERI_YOK : puanBicimi.format(ortalama);
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
/** import_log'a yazılacak okuma özeti (source degerlendirme, mode screen). */
export interface GelisimAktarimLogu {
  baslangic: Date;
  bitis: Date;
  sonuc: "success" | "partial" | "failed";
  islenen: number;
  reddedilen: number;
  /** Satır hataları; başarısız okumada nedeni (T-13.1). */
  hatalar: readonly (GelisimOkumaHatasi | OkumaHatasiKaydi)[];
}

export interface GelisimOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', 'degerlendirme_sonuc', 'read'). */
  izinVar(): Promise<boolean>;
  /**
   * Verilen sprintlerin yayımlanmış satırları; görünüm henüz yoksa null.
   * E6-T03 yalnız seçili sprinti, E6-T05 programın seçili sprinte kadarki
   * sprintlerini (önceki sprint ve son yayımlanmış dönem için) tek sorguda ister.
   */
  oku(sprintIdler: readonly number[]): Promise<readonly unknown[] | null>;
  logYaz(log: GelisimAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type GelisimOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm henüz yoksa sütun "Veri yok" der, ekran kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      ortalamalar: GelisimOrtalamalari;
      hatalar: GelisimOkumaHatasi[];
    };

export const GELISIM_OKUMA_HATASI =
  "360° Değerlendirme'den ekip ortalamaları okunamadı.";

/** Birden çok sprintin doğrulanmış satırları (E6-T05). */
export type GelisimDonemleriSonucu =
  | Exclude<GelisimOkumaSonucu, { durum: "tamam" }>
  | {
      durum: "tamam";
      satirlar: GelisimSatiri[];
      hatalar: GelisimOkumaHatasi[];
    };

/**
 * Seçili sprintin ekip ortalamaları (E6-T03). Okuma
 * gelisimDonemleriniOku'dadır; sprint seçili değilse görünüme gidilmez.
 */
export async function gelisimOku(
  b: GelisimOkumaBagimliliklari,
  sprintId: number | null,
): Promise<GelisimOkumaSonucu> {
  const sonuc = await gelisimDonemleriniOku(
    b,
    sprintId === null ? [] : [sprintId],
  );
  if (sonuc.durum !== "tamam") return sonuc;
  return {
    durum: "tamam",
    ortalamalar: gelisimOrtalamalari(sonuc.satirlar, sprintId),
    hatalar: sonuc.hatalar,
  };
}

/**
 * Ekran açılışı ve "Yenile" için tek okuma, bir ya da birden çok sprint:
 *   1. İzin (getClaims oturumuyla has_permission); yoksa hiçbir şey okunmaz.
 *   2. Sprint verilmezse görünüme gidilmez; bütün ekipler "Veri yok".
 *   3. Görünüm service_role ile okunur; yoksa "gorunum_yok".
 *   4. Satırlar doğrulanır, geçersizler hata raporuna girer.
 *   5. Okuma import_log'a yazılır (source degerlendirme, mode screen).
 *      Başarısız okuma da "failed" ve nedeniyle yazılır; log yazılamaması
 *      okumayı durdurmaz (T-13.1, divizyon-veri kaynak-okuma-zamani.md).
 */
export async function gelisimDonemleriniOku(
  b: GelisimOkumaBagimliliklari,
  sprintIdler: readonly number[],
): Promise<GelisimDonemleriSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
  } catch {
    return { durum: "hata", mesaj: GELISIM_OKUMA_HATASI };
  }
  if (sprintIdler.length === 0) {
    return { durum: "tamam", satirlar: [], hatalar: [] };
  }

  const baslangic = simdi();
  try {
    const ham = await b.oku(sprintIdler);
    if (ham === null) return { durum: "gorunum_yok" };
    const { satirlar, hatalar } = satirlariDogrula(ham);

    const reddedilen = new Set(hatalar.map((h) => h.sira)).size;
    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc =
      reddedilen === 0 ? "success" : satirlar.length > 0 ? "partial" : "failed";
    okumaSonucunuKaydet(GELISIM_KAYNAGI, sonuc, bitis, reddedilen);
    await loguDene(GELISIM_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc,
        islenen: satirlar.length,
        reddedilen,
        hatalar,
      }),
    );

    return { durum: "tamam", satirlar, hatalar };
  } catch (hata) {
    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc = "failed";
    okumaSonucunuKaydet(GELISIM_KAYNAGI, sonuc, bitis);
    await loguDene(GELISIM_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc,
        islenen: 0,
        reddedilen: 0,
        hatalar: [okumaHatasiKaydi("gelisim-okuma", hata)],
      }),
    );
    return { durum: "hata", mesaj: GELISIM_OKUMA_HATASI };
  }
}
