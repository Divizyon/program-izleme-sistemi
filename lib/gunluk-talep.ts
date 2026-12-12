import { z } from "zod";

import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  dogrula,
  kimlik,
  zorunluMetin,
  type DogrulamaHatasi,
} from "@/lib/dogrulama";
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
// İzleme'ye kopyalanmaz (K4, AC-00.6): ekran açılınca ve "Yenile"de Günlük'ün
// talep görünümleri okunur (dv#214):
//   - gunluk.pizle_gunluk_talep_v1: bir satır = bir talep
//   - gunluk.pizle_gunluk_talep_durum_v1: bir satır = bir durum değişikliği
// Sözleşme: divizyon-veri docs/izleme/pizle_gunluk_talep_v1-sozlesme.md.
//
// PO'nun istediği alanlar okunur: açılış, ilk yanıt, durum ve durum geçmişi.
// Talep sahibinin ve durumu değiştirenin kimliği, tür, başlık, açıklama ve
// mesajlar okunmaz.
//
// Program, katılım ekranlarıyla aynı kuralla seçilir (programKapsami, T-1.1);
// programın başı ilk dönemin başlangıcıdır (ortak.iterations.starts_on).
// Talep, açılış günü (Türkiye günü) programın içindeyse alınır.
//
// Bu dosya saf mantıktır. Veritabanı işleri
// lib/supabase/gunluk-talep-deposu.ts'te (server-only, service_role; K4).

/** Talep görünümü (dv#214). Şema katılım okumasıyla aynıdır (gunluk). */
export const TALEP_GORUNUMU = "pizle_gunluk_talep_v1";

/** Talep durum geçmişi görünümü (dv#214). */
export const TALEP_DURUM_GORUNUMU = "pizle_gunluk_talep_durum_v1";

/** Talep görünümünden seçilen sütunlar; sahip ve tür seçilmez. */
export const TALEP_SUTUNLARI = "request_id, status, created_at, first_reply_at";

/** Durum geçmişinden seçilen sütunlar; değiştirenin kimliği seçilmez. */
export const TALEP_DURUM_SUTUNLARI =
  "event_id, request_id, from_status, to_status, changed_at";

/**
 * Okuma izninin kaynağı. Aktiflikte olduğu gibi katalogda ayrı bir kaynak
 * yok; katılım izni kullanılır (PR açıklamasında açık soru).
 */
export const TALEP_IZIN_KAYNAGI = KATILIM_IZIN_KAYNAGI;

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

const zamanDamgasi = zorunluMetin().refine(
  (v) => !Number.isNaN(Date.parse(v)),
  "Geçersiz zaman damgası",
);

/** Boş olabilen zaman damgası (ilk yanıt yoksa boş). */
const bosOlabilirZaman = z.preprocess(
  (d) => d ?? null,
  z.union([z.null(), zamanDamgasi]),
);

/** Boş olabilen durum kodu (açılış satırında eski durum boş). */
const bosOlabilirMetin = z.preprocess(
  (d) => d ?? null,
  z.union([z.null(), z.string()]),
);

/** pizle_gunluk_talep_v1'in bir satırı (yalnız seçilen sütunlar). */
export const talepSatiriSemasi = z.object({
  request_id: zorunlu(kimlik()),
  /** Durum kodu olduğu gibi (open, claimed, answered, closed, cancelled…). */
  status: zorunlu(zorunluMetin()),
  /** Talebin açıldığı zaman. */
  created_at: zorunlu(zamanDamgasi),
  /** Sahip dışında birinin ilk mesajı; yanıt yoksa boş. */
  first_reply_at: bosOlabilirZaman,
});

/** pizle_gunluk_talep_durum_v1'in bir satırı (yalnız seçilen sütunlar). */
export const talepDurumSatiriSemasi = z.object({
  /** Sıra numarası (bigint); doğru sıra event_id artan sırasıdır. */
  event_id: zorunlu(
    z.union([z.number().int(), z.string().regex(/^\d+$/)]).transform(Number),
  ),
  request_id: zorunlu(kimlik()),
  from_status: bosOlabilirMetin,
  to_status: zorunlu(zorunluMetin()),
  changed_at: zorunlu(zamanDamgasi),
});

/** Talebin bir durum değişikliği. */
export interface TalepDurumDegisikligi {
  /** Eski durum; açılış satırında null. */
  eski: string | null;
  yeni: string;
  /** Değişiklik zamanı (ISO metin, görünümden geldiği gibi). */
  zaman: string;
}

/** Ekrana giden talep: PO'nun istediği alanlar, kişi bilgisi yok. */
export interface GunlukTalep {
  talepId: string;
  /** Açılış zamanı (ISO metin). */
  acilisZamani: string;
  /** İlk yanıt zamanı (ISO metin); yanıt yoksa null. */
  ilkYanitZamani: string | null;
  /** Güncel durum kodu. */
  durum: string;
  /** Durum geçmişi, event_id sırasıyla (eskiden yeniye). */
  durumGecmisi: TalepDurumDegisikligi[];
}

/** Hata raporunda bir satır: hangi görünümün kaçıncı kaydı, hangi alan. */
export interface TalepOkumaHatasi extends DogrulamaHatasi {
  gorunum: typeof TALEP_GORUNUMU | typeof TALEP_DURUM_GORUNUMU;
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Talep bugünkü programın mı: açılış günü (Türkiye günü) programın başı ile
 * sonu arasında. Program yoksa hayır.
 */
export function programdaMi(
  acilisZamani: string,
  kapsam: ProgramKapsami | null,
): boolean {
  if (kapsam === null) return false;
  const gun = istanbulGunu(new Date(acilisZamani));
  return kapsam.baslangic <= gun && gun <= kapsam.bitis;
}

/**
 * Talep ve durum satırlarını doğrular, talepleri programa göre süzer ve
 * durum geçmişini taleplere bağlar.
 *
 * - Zorunlu alanı eksik ya da biçimi hatalı satır T-1.2'nin kodlarıyla
 *   rapora girer, listeye girmez.
 * - Program dışındaki talep hata değildir; yalnızca listeye girmez. Onun
 *   durum satırları da alınmaz.
 * - Satırda başka alan varsa taşınmaz.
 *
 * Talepler açılış zamanına göre eskiden yeniye sıralanır.
 */
export function talepleriDerle(
  talepHam: readonly unknown[],
  durumHam: readonly unknown[],
  kapsam: ProgramKapsami | null,
): { talepler: GunlukTalep[]; hatalar: TalepOkumaHatasi[] } {
  const hatalar: TalepOkumaHatasi[] = [];
  const talepler = new Map<string, GunlukTalep>();

  talepHam.forEach((girdi, i) => {
    const sonuc = dogrula(talepSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) {
        hatalar.push({ ...h, gorunum: TALEP_GORUNUMU, sira: i + 1 });
      }
      return;
    }
    const s = sonuc.veri;
    if (!programdaMi(s.created_at, kapsam)) return;
    talepler.set(s.request_id, {
      talepId: s.request_id,
      acilisZamani: s.created_at,
      ilkYanitZamani: s.first_reply_at,
      durum: s.status,
      durumGecmisi: [],
    });
  });

  const gecmis = new Map<
    string,
    { sira: number; degisiklik: TalepDurumDegisikligi }[]
  >();
  durumHam.forEach((girdi, i) => {
    const sonuc = dogrula(talepDurumSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) {
        hatalar.push({ ...h, gorunum: TALEP_DURUM_GORUNUMU, sira: i + 1 });
      }
      return;
    }
    const s = sonuc.veri;
    if (!talepler.has(s.request_id)) return;
    const liste = gecmis.get(s.request_id) ?? [];
    liste.push({
      sira: s.event_id,
      degisiklik: {
        eski: s.from_status,
        yeni: s.to_status,
        zaman: s.changed_at,
      },
    });
    gecmis.set(s.request_id, liste);
  });

  for (const [talepId, liste] of gecmis) {
    const talep = talepler.get(talepId);
    if (!talep) continue;
    talep.durumGecmisi = liste
      .sort((a, b) => a.sira - b.sira)
      .map((d) => d.degisiklik);
  }

  return {
    talepler: [...talepler.values()].sort(
      (a, b) => Date.parse(a.acilisZamani) - Date.parse(b.acilisZamani),
    ),
    hatalar,
  };
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface TalepOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', TALEP_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Talep görünümünün ham satırları; görünüm henüz yoksa null. */
  talepleriOku(): Promise<readonly unknown[] | null>;
  /** Durum geçmişi görünümünün ham satırları; görünüm henüz yoksa null. */
  durumlariOku(): Promise<readonly unknown[] | null>;
  /** ortak.iterations satırları (programKapsami'nin girdisi). */
  iterasyonlar(): Promise<readonly IterasyonSatiri[]>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type TalepOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünümler dev'de yoksa ekran "veri yok" der, kırılmaz. */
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
 *   2. Talep ve durum görünümleri okunur; biri yoksa "gorunum_yok".
 *   3. Program kapsamı ortak.iterations'tan bulunur.
 *   4. Satırlar doğrulanır, talepler programa göre süzülür, durum geçmişi
 *      bağlanır.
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
    const [talepHam, durumHam] = await Promise.all([
      b.talepleriOku(),
      b.durumlariOku(),
    ]);
    if (talepHam === null || durumHam === null) {
      return { durum: "gorunum_yok" };
    }

    const bugun = istanbulGunu(simdi());
    const iterasyonlar = await b.iterasyonlar();
    const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
    const { talepler, hatalar } = talepleriDerle(talepHam, durumHam, kapsam);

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
