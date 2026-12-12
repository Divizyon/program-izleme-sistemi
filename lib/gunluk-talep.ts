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
  type KatilimAktarimLogu,
} from "@/lib/gunluk-katilim";
import {
  iterasyondanProgram,
  programKapsami,
  type ProgramKapsami,
} from "@/lib/program-secimi";

// Dijital Günlük'ten talep okuma (T-18.6, AC-18.1, 18.2, 18.7–18.9). Talepler
// Program İzleme'ye kopyalanmaz (K4, AC-00.6): ekran açılınca ve "Yenile"de
// Günlük'ün talep görünümü okunur (dv#214, gunluk.pizle_gunluk_talep_v1).
// Sözleşme: divizyon-veri docs/izleme/pizle_gunluk_talep_v1-sozlesme.md.
//
// Okunan alanlar (talep başına bir satır): talep kimliği, tür, açılma zamanı
// ve dönem kimliği. İlk yanıt zamanı, durum geçmişi ve yanıt süresi T-18.7'de
// (lib/gunluk-talep-yanit.ts). Talep içeriği, mesajlar ve talep sahibi
// okunmaz. Durum yalnızca geri alınan talebi ayırmak için okunur, taşınmaz.
//
// Kurallar (PO, Sıla Ergezen, 12 Aralık):
// - Tür üç gruptur: Öneri, Destek, Diğer. Üçü de toplama girer; ekranda ayrı
//   ayrı seçilebilir, varsayılan görünümde hepsi birlikte.
// - Geri alınan (cancelled) talep toplamdan düşer, hiçbir sayıya girmez.
//   Silinen talep görünüme hiç gelmez.
// - Açılma zamanı Türkiye saatiyle kullanılır; gece 23:30'da açılan talep
//   Türkiye gününe düşer.
// - Dönem, açılma gününü ortak.iterations ile eşleştirerek Program İzleme'de
//   bulunur; Günlük'ten alan istenmez. Programın başı da aynı yerden gelir
//   (ilk dönemin starts_on'u; programKapsami, T-1.1).
//
// Bu dosya saf mantıktır. Veritabanı işleri
// lib/supabase/gunluk-talep-deposu.ts'te (server-only, service_role; K4).

/** Talep görünümü (dv#214). Şema katılım okumasıyla aynıdır (gunluk). */
export const TALEP_GORUNUMU = "pizle_gunluk_talep_v1";

/** Talep görünümünden seçilen sütunlar; sahip ve yanıt bilgisi seçilmez. */
export const TALEP_SUTUNLARI = "request_id, type_code, created_at, status";

/**
 * Okuma izninin kaynağı. Katalogda talep için ayrı bir kaynak yok; katılım
 * izni kullanılır (PR açıklamasında açık soru).
 */
export const TALEP_IZIN_KAYNAGI = KATILIM_IZIN_KAYNAGI;

/** Geri alınan talebin durumu; bu talep hiçbir sayıya girmez. */
export const GERI_ALINAN_DURUM = "cancelled";

/** Tür grubu (ekranda ayrı ayrı seçilebilir). */
export type TurGrubu = "oneri" | "destek" | "diger";

export const TUR_GRUBU_ADLARI: Readonly<Record<TurGrubu, string>> = {
  oneri: "Öneri",
  destek: "Destek",
  diger: "Diğer",
};

/** Tür kodlarının grubu (PO, 12 Aralık). */
export const TUR_GRUPLARI: Readonly<Record<string, TurGrubu>> = {
  project_proposal: "oneri",
  tech_support: "destek",
  program_mentoring: "destek",
  venue_operations: "destek",
  other: "diger",
};

/**
 * Türün grubu. Günlük'te admin yeni tür ekleyebilir; listede olmayan kod
 * PO kararı gelene kadar "Diğer"e girer (PR açıklamasında açık soru).
 */
export function turGrubu(turKodu: string): TurGrubu {
  return TUR_GRUPLARI[turKodu] ?? "diger";
}

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

const zamanDamgasi = zorunluMetin().refine(
  (v) => !Number.isNaN(Date.parse(v)),
  "E02",
);

/** pizle_gunluk_talep_v1'in bir satırı (yalnız seçilen sütunlar). */
export const talepSatiriSemasi = z.object({
  request_id: zorunlu(kimlik()),
  /** Tür kodu olduğu gibi (tech_support, project_proposal, …). */
  type_code: zorunlu(zorunluMetin()),
  /** Talebin açıldığı zaman. */
  created_at: zorunlu(zamanDamgasi),
  /** Yalnızca geri alınanı ayırmak için; taşınmaz. */
  status: zorunlu(zorunluMetin()),
});

/** Ekrana giden talep: PO'nun istediği alanlar, kişi bilgisi yok. */
export interface GunlukTalep {
  talepId: string;
  /** Tür kodu (Günlük'teki gibi). */
  tur: string;
  /** Türün grubu: Öneri, Destek ya da Diğer. */
  turGrubu: TurGrubu;
  /** Açılma zamanı (ISO metin, görünümden geldiği gibi). */
  acilisZamani: string;
  /** Açılma günü, Türkiye saatiyle ("YYYY-AA-GG"). */
  acilisGunu: Gun;
  /** Açılma gününün dönemi (ortak.iterations.id). */
  donemId: number;
}

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface TalepOkumaHatasi extends DogrulamaHatasi {
  gorunum: typeof TALEP_GORUNUMU;
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Açılma gününün programdaki dönemi (ortak.iterations.id). Gün programın
 * dışındaysa ya da program yoksa null.
 */
export function talepDonemi(
  acilisGunu: Gun,
  kapsam: ProgramKapsami | null,
): number | null {
  if (kapsam === null) return null;
  const donem = kapsam.donemler.find(
    (d) => d.baslangic <= acilisGunu && acilisGunu <= d.bitis,
  );
  return donem?.id ?? null;
}

/**
 * Talep satırlarını doğrular, geri alınanları ve program dışındakileri
 * ayırır, türün grubunu ve açılma gününün dönemini bulur.
 *
 * - Zorunlu alanı eksik ya da biçimi hatalı satır T-1.2'nin kodlarıyla
 *   rapora girer, listeye girmez.
 * - Geri alınan ve program dışındaki talep hata değildir; yalnızca listeye
 *   girmez.
 * - Satırda başka alan varsa taşınmaz.
 *
 * Talepler açılma zamanına göre eskiden yeniye sıralanır.
 */
export function talepleriDerle(
  talepHam: readonly unknown[],
  kapsam: ProgramKapsami | null,
): {
  talepler: GunlukTalep[];
  hatalar: TalepOkumaHatasi[];
  /** Doğrulamadan geçen satır sayısı. */
  gecerliSatir: number;
} {
  const hatalar: TalepOkumaHatasi[] = [];
  const talepler: GunlukTalep[] = [];
  let gecerliSatir = 0;

  talepHam.forEach((girdi, i) => {
    const sonuc = dogrula(talepSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) {
        hatalar.push({ ...h, gorunum: TALEP_GORUNUMU, sira: i + 1 });
      }
      return;
    }
    gecerliSatir++;
    const s = sonuc.veri;
    if (s.status === GERI_ALINAN_DURUM) return;
    const acilisGunu = istanbulGunu(new Date(s.created_at));
    const donemId = talepDonemi(acilisGunu, kapsam);
    if (donemId === null) return;
    talepler.push({
      talepId: s.request_id,
      tur: s.type_code,
      turGrubu: turGrubu(s.type_code),
      acilisZamani: s.created_at,
      acilisGunu,
      donemId,
    });
  });

  return {
    talepler: talepler.sort(
      (a, b) => Date.parse(a.acilisZamani) - Date.parse(b.acilisZamani),
    ),
    hatalar,
    gecerliSatir,
  };
}

/** Seçili tür gruplarındaki talepler; seçim boşsa hepsi (varsayılan). */
export function tureGoreSuz(
  talepler: readonly GunlukTalep[],
  gruplar: ReadonlySet<TurGrubu>,
): GunlukTalep[] {
  if (gruplar.size === 0) return [...talepler];
  return talepler.filter((t) => gruplar.has(t.turGrubu));
}

/**
 * Okumanın import_log özeti (source gunluk, mode screen; diğer Günlük
 * okumalarıyla aynı). Reddedilen: hatalı satır sayısı. Hata yoksa success;
 * hatalı satır varken geçerli satır da varsa partial; hiç geçerli satır
 * yoksa failed.
 */
export function talepOkumaLogu(
  baslangic: Date,
  bitis: Date,
  gecerliSatir: number,
  hatalar: readonly TalepOkumaHatasi[],
): KatilimAktarimLogu {
  const reddedilen = new Set(hatalar.map((h) => h.sira)).size;
  return {
    baslangic,
    bitis,
    sonuc:
      reddedilen === 0 ? "success" : gecerliSatir > 0 ? "partial" : "failed",
    islenen: gecerliSatir,
    reddedilen,
    hatalar: [...hatalar],
  };
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface TalepOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', TALEP_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Talep görünümünün ham satırları; görünüm henüz yoksa null. */
  talepleriOku(): Promise<readonly unknown[] | null>;
  /** ortak.iterations satırları (programKapsami'nin girdisi). */
  iterasyonlar(): Promise<readonly IterasyonSatiri[]>;
  /** Okumayı izleme.import_log'a yazar (source gunluk, mode screen). */
  logYaz(log: KatilimAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type TalepOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm dev'de yoksa ekran "veri yok" der, kırılmaz. */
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
 *   1. İzin; yoksa hiçbir şey okunmaz, log yazılmaz.
 *   2. Talep görünümü okunur; yoksa "gorunum_yok".
 *   3. Program kapsamı ortak.iterations'tan bulunur.
 *   4. Satırlar doğrulanır; geri alınan ve program dışı talepler ayrılır;
 *      tür grubu ve dönem bulunur.
 *   5. Okuma import_log'a bir satır yazar.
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

  const baslangic = simdi();
  try {
    const talepHam = await b.talepleriOku();
    if (talepHam === null) return { durum: "gorunum_yok" };

    const bugun = istanbulGunu(baslangic);
    const iterasyonlar = await b.iterasyonlar();
    const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
    const { talepler, hatalar, gecerliSatir } = talepleriDerle(
      talepHam,
      kapsam,
    );
    await b.logYaz(talepOkumaLogu(baslangic, simdi(), gecerliSatir, hatalar));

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
