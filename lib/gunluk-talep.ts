import { z } from "zod";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { dogrula, zorunluMetin, type DogrulamaHatasi } from "@/lib/dogrulama";
import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import {
  KATILIM_IZIN_KAYNAGI,
  okumaHatasiniKaydet,
} from "@/lib/gunluk-katilim";
import {
  iterasyondanProgram,
  programKapsami,
  type ProgramKapsami,
} from "@/lib/program-secimi";

// Dijital Günlük'ten talep okuma (T-18.6, AC-18.1–18.5). Talepler Program
// İzleme'ye kopyalanmaz (K4, AC-00.6): ekran açılınca ve "Yenile"de
// gunluk.pizle_gunluk_v1 okunur. Bir satır = bir talep; yalnızca talep
// kimliği, açılma zamanı ve dönem kimliği okunur. Talep metni, mesajlar ve
// talep sahibinin kimliği okunmaz.
//
// Program başı, ortak.iterations'taki dönemin başlangıç günüdür (starts_on);
// program, katılım ekranlarıyla aynı kuralla seçilir (programKapsami, T-1.1).
//
// Bu dosya saf mantıktır. Veritabanı işleri
// lib/supabase/gunluk-talep-deposu.ts'te (server-only, service_role; K4).

/** Görünümün adı (Günlük ekibi talep alanlarını bu görünüme ekler). */
export const TALEP_GORUNUMU = "pizle_gunluk_v1";

/**
 * Görünümdeki talep sütunlarının adları. Günlük ekibi alanları ekleyince
 * kesinleşir; ad değişirse yalnızca burası değişir.
 */
export const TALEP_SUTUNLARI = {
  kimlik: "request_id",
  acilma: "opened_at",
  donem: "iteration_id",
} as const;

/**
 * Okuma izninin kaynağı. Aktiflikte olduğu gibi katalogda ayrı bir kaynak
 * yok; katılım izni kullanılır (PR açıklamasında açık soru).
 */
export const TALEP_IZIN_KAYNAGI = KATILIM_IZIN_KAYNAGI;

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

const metinYaDaSayi = z
  .union([zorunluMetin(), z.number().int()])
  .transform(String);

const zamanDamgasi = zorunluMetin().refine(
  (v) => !Number.isNaN(Date.parse(v)),
  "Geçersiz zaman damgası",
);

/** Görünümün bir talep satırı: üç alan, içerik yok. */
export const talepSatiriSemasi = z.object({
  [TALEP_SUTUNLARI.kimlik]: zorunlu(metinYaDaSayi),
  [TALEP_SUTUNLARI.acilma]: zorunlu(zamanDamgasi),
  [TALEP_SUTUNLARI.donem]: zorunlu(z.number().int().positive()),
});

/** Ekrana giden talep: yalnızca üç alan. */
export interface GunlukTalep {
  talepId: string;
  /** Açılma zamanı (ISO metin, görünümden geldiği gibi). */
  acilmaZamani: string;
  /** ortak.iterations.id */
  donemId: number;
}

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface TalepOkumaHatasi extends DogrulamaHatasi {
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Talep bugünkü programın mı: dönemi programın dönemlerinden biri ve
 * program başladıktan sonra (Türkiye günüyle) açılmış. Program yoksa hayır.
 */
export function programdaMi(
  acilmaZamani: string,
  donemId: number,
  kapsam: ProgramKapsami | null,
): boolean {
  if (kapsam === null) return false;
  return (
    kapsam.kimlikler.has(donemId) &&
    istanbulGunu(new Date(acilmaZamani)) >= kapsam.baslangic
  );
}

/**
 * Satırları doğrular ve programa göre süzer.
 *
 * - Zorunlu alanı eksik ya da biçimi hatalı satır T-1.2'nin kodlarıyla
 *   rapora girer, listeye girmez.
 * - Program dışındaki talep hata değildir; yalnızca listeye girmez.
 * - Satırda başka alan varsa taşınmaz (talep metni, mesaj, sahip okunmaz).
 *
 * Talepler açılma zamanına göre eskiden yeniye sıralanır.
 */
export function talepSatirlariniDogrula(
  ham: readonly unknown[],
  kapsam: ProgramKapsami | null,
): { talepler: GunlukTalep[]; hatalar: TalepOkumaHatasi[] } {
  const talepler: GunlukTalep[] = [];
  const hatalar: TalepOkumaHatasi[] = [];
  ham.forEach((girdi, i) => {
    const sira = i + 1;
    const sonuc = dogrula(talepSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) hatalar.push({ ...h, sira });
      return;
    }
    const satir = sonuc.veri;
    const talep: GunlukTalep = {
      talepId: satir[TALEP_SUTUNLARI.kimlik],
      acilmaZamani: satir[TALEP_SUTUNLARI.acilma],
      donemId: satir[TALEP_SUTUNLARI.donem],
    };
    if (programdaMi(talep.acilmaZamani, talep.donemId, kapsam)) {
      talepler.push(talep);
    }
  });
  talepler.sort(
    (a, b) => Date.parse(a.acilmaZamani) - Date.parse(b.acilmaZamani),
  );
  return { talepler, hatalar };
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface TalepOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', TALEP_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Görünümün ham talep satırları; görünüm ya da alanlar henüz yoksa null. */
  oku(): Promise<readonly unknown[] | null>;
  /** ortak.iterations satırları (programKapsami'nin girdisi). */
  iterasyonlar(): Promise<readonly IterasyonSatiri[]>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type TalepOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm ya da talep alanları dev'de yoksa ekran "veri yok" der. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      talepler: GunlukTalep[];
      hatalar: TalepOkumaHatasi[];
      /** Programın başlangıç günü (ilk dönemin starts_on'u); program yoksa null. */
      programBaslangici: Gun | null;
      /** Okumanın Türkiye günü. */
      bugun: Gun;
    };

export const TALEP_OKUMA_HATASI_MESAJI =
  "Dijital Günlük'ten talepler okunamadı. Son okunan veri gösteriliyor.";

/**
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin; yoksa hiçbir şey okunmaz.
 *   2. Görünüm okunur; yoksa "gorunum_yok".
 *   3. Program kapsamı ortak.iterations'tan bulunur.
 *   4. Satırlar doğrulanır ve programa göre süzülür.
 * Bir adım hata verirse "hata" döner; önceki veriyi tutmak çağıranın işi.
 */
export async function gunlukTalepleriniOku(
  b: TalepOkumaBagimliliklari,
): Promise<TalepOkumaSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
  } catch (hata) {
    okumaHatasiniKaydet("talep-izin", hata);
    return { durum: "hata", mesaj: TALEP_OKUMA_HATASI_MESAJI };
  }

  try {
    const ham = await b.oku();
    if (ham === null) return { durum: "gorunum_yok" };

    const bugun = istanbulGunu(simdi());
    const iterasyonlar = await b.iterasyonlar();
    const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
    const { talepler, hatalar } = talepSatirlariniDogrula(ham, kapsam);

    return {
      durum: "tamam",
      talepler,
      hatalar,
      programBaslangici: kapsam?.baslangic ?? null,
      bugun,
    };
  } catch (hata) {
    okumaHatasiniKaydet("talep-okuma", hata);
    return { durum: "hata", mesaj: TALEP_OKUMA_HATASI_MESAJI };
  }
}