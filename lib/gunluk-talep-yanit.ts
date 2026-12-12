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
import {
  yanitDurumu,
  yanitSuresiMs,
  type YanitDurumu,
} from "@/lib/yanit-suresi";

// Dijital Günlük talep yanıtı ve durumu (T-18.7, AC-18.3–18.6). Talep
// listesinin temel okuması (kimlik, tür, açılma zamanı, dönem) T-18.6'dadır;
// bu okuma aynı görünümlerden (dv#214) yanıt ve durum bilgisini ekler:
//   - gunluk.pizle_gunluk_talep_v1: ilk yanıt zamanı ve güncel durum
//   - gunluk.pizle_gunluk_talep_durum_v1: durum geçmişi
// Sözleşme: divizyon-veri docs/izleme/pizle_gunluk_talep_v1-sozlesme.md.
// Talepler Program İzleme'ye kopyalanmaz (K4); ekran açılınca ve "Yenile"de
// okunur. Sonuç T-18.6'nın listesine talep kimliğiyle bağlanır.
//
// Okunmayanlar: üstlenen kişi, kapanış zamanı, "çözümle kapandı mı", talep
// sahibi ve durumu değiştirenin kimliği. Geri alınan (cancelled) talep
// hiçbir sayıya girmez.
//
// Program, katılım ekranlarıyla aynı kuralla seçilir (programKapsami); talep,
// açılış günü (Türkiye günü) programın içindeyse alınır.
//
// Bu dosya saf mantıktır. Veritabanı işleri
// lib/supabase/gunluk-talep-yanit-deposu.ts'te (server-only, service_role).

/** Talep görünümü (dv#214). Şema katılım okumasıyla aynıdır (gunluk). */
export const TALEP_GORUNUMU = "pizle_gunluk_talep_v1";

/** Talep durum geçmişi görünümü (dv#214). */
export const TALEP_DURUM_GORUNUMU = "pizle_gunluk_talep_durum_v1";

/**
 * Talep görünümünden seçilen sütunlar: kimlik ve açılış (süre ve program
 * süzmesi için), ilk yanıt ve güncel durum.
 */
export const TALEP_YANIT_SUTUNLARI =
  "request_id, created_at, first_reply_at, status";

/** Durum geçmişinden seçilen sütunlar; değiştirenin kimliği seçilmez. */
export const TALEP_DURUM_SUTUNLARI =
  "event_id, request_id, from_status, to_status, changed_at";

/**
 * Okuma izninin kaynağı. Katalogda talep için ayrı kaynak yok; katılım izni
 * kullanılır (T-18.6 ile aynı; PR açıklamasında açık soru).
 */
export const TALEP_IZIN_KAYNAGI = KATILIM_IZIN_KAYNAGI;

/**
 * Durum kodlarının ekrandaki adı (PO, Sıla Ergezen, 12 Aralık). Geri alınan
 * talep listeye girmez; adı durum geçmişinde görünür. Bilinmeyen kod olduğu
 * gibi gösterilir.
 */
export const DURUM_ADLARI: Readonly<Record<string, string>> = {
  open: "Açıldı",
  claimed: "Üstlendi",
  answered: "Çözüldü",
  closed: "Kapatıldı",
  cancelled: "Geri alındı",
};

/**
 * Geri alınan talebin durumu. Bu talep hiçbir sayıya girmez (PO, 12 Aralık);
 * listeye alınmaz. Silinen talep görünüme hiç gelmez.
 */
export const GERI_ALINAN_DURUM = "cancelled";

export function durumAdi(kod: string): string {
  return DURUM_ADLARI[kod] ?? kod;
}

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

const zamanDamgasi = zorunluMetin().refine(
  (v) => !Number.isNaN(Date.parse(v)),
  "E02",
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
export const talepYanitSatiriSemasi = z
  .object({
    request_id: zorunlu(kimlik()),
    created_at: zorunlu(zamanDamgasi),
    /** Sahip dışında birinin ilk mesajı; yanıt yoksa boş. */
    first_reply_at: bosOlabilirZaman,
    /** Durum kodu olduğu gibi (open, claimed, answered, closed, cancelled…). */
    status: zorunlu(zorunluMetin()),
  })
  .refine(
    (s) =>
      s.first_reply_at === null ||
      Date.parse(s.first_reply_at) >= Date.parse(s.created_at),
    { message: "E02", path: ["first_reply_at"] },
  );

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
  /** Eski durum kodu; açılış satırında null. */
  eski: string | null;
  yeni: string;
  /** Değişiklik zamanı (ISO metin, görünümden geldiği gibi). */
  zaman: string;
}

/** Bir talebin yanıt ve durum bilgisi; T-18.6 listesine talepId ile bağlanır. */
export interface TalepYanitBilgisi {
  talepId: string;
  /** Açılış zamanı (ISO metin); süre bundan hesaplanır. */
  acilisZamani: string;
  /** İlk yanıt zamanı (ISO metin); yanıt yoksa null. */
  ilkYanitZamani: string | null;
  /** İlk yanıt varsa "yanitlandi"; durum bu ayrımda kullanılmaz. */
  yanitDurumu: YanitDurumu;
  /** Açılıştan ilk yanıta süre (ms); yanıt yoksa null. */
  yanitSuresiMs: number | null;
  /** Güncel durum kodu. */
  durum: string;
  /** Durum geçmişi, event_id sırasıyla (eskiden yeniye). */
  durumGecmisi: TalepDurumDegisikligi[];
  /** Geçmişte kapanıp yeniden açılmış mı (closed → başka durum). */
  yenidenAcildi: boolean;
}

/** Hata raporunda bir satır: hangi görünümün kaçıncı kaydı, hangi alan. */
export interface TalepYanitOkumaHatasi extends DogrulamaHatasi {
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
 * Talep ve durum satırlarını doğrular, talepleri programa göre süzer, durum
 * geçmişini bağlar ve yanıt süresini hesaplar.
 *
 * - Zorunlu alanı eksik ya da biçimi hatalı satır (ilk yanıtı açılıştan önce
 *   olan dahil) hata raporuna girer, listeye girmez.
 * - Program dışındaki ve geri alınan (cancelled) talep hata değildir;
 *   yalnızca listeye girmez. Onun durum satırları da alınmaz.
 *
 * Sonuç açılış zamanına göre eskiden yeniye sıralanır.
 */
export function talepYanitlariniDerle(
  talepHam: readonly unknown[],
  durumHam: readonly unknown[],
  kapsam: ProgramKapsami | null,
): {
  talepler: TalepYanitBilgisi[];
  hatalar: TalepYanitOkumaHatasi[];
  /** Doğrulamadan geçen satır sayısı (iki görünüm birlikte). */
  gecerliSatir: number;
} {
  const hatalar: TalepYanitOkumaHatasi[] = [];
  let gecerliSatir = 0;
  const talepler = new Map<string, TalepYanitBilgisi>();

  talepHam.forEach((girdi, i) => {
    const sonuc = dogrula(talepYanitSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) {
        hatalar.push({ ...h, gorunum: TALEP_GORUNUMU, sira: i + 1 });
      }
      return;
    }
    gecerliSatir++;
    const s = sonuc.veri;
    if (s.status === GERI_ALINAN_DURUM) return;
    if (!programdaMi(s.created_at, kapsam)) return;
    talepler.set(s.request_id, {
      talepId: s.request_id,
      acilisZamani: s.created_at,
      ilkYanitZamani: s.first_reply_at,
      yanitDurumu: yanitDurumu(s.first_reply_at),
      yanitSuresiMs: yanitSuresiMs(s.created_at, s.first_reply_at),
      durum: s.status,
      durumGecmisi: [],
      yenidenAcildi: false,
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
    gecerliSatir++;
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
    // Yeniden açılma geçmişten görülür; yanıt süresini değiştirmez.
    talep.yenidenAcildi = talep.durumGecmisi.some(
      (d) => d.eski === "closed" && d.yeni !== "closed",
    );
  }

  return {
    talepler: [...talepler.values()].sort(
      (a, b) => Date.parse(a.acilisZamani) - Date.parse(b.acilisZamani),
    ),
    hatalar,
    gecerliSatir,
  };
}

/**
 * Okumanın import_log özeti (source gunluk, mode screen; diğer Günlük
 * okumalarıyla aynı, T-12.2). Reddedilen: hatalı satır sayısı (görünüm +
 * sıra tekil). Hata yoksa success; hatalı satır varken geçerli satır da
 * varsa partial; hiç geçerli satır yoksa failed.
 */
export function talepYanitLogu(
  baslangic: Date,
  bitis: Date,
  gecerliSatir: number,
  hatalar: readonly TalepYanitOkumaHatasi[],
): KatilimAktarimLogu {
  const reddedilen = new Set(hatalar.map((h) => `${h.gorunum}:${h.sira}`)).size;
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
export interface TalepYanitBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', TALEP_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Talep görünümünün ham satırları; görünüm henüz yoksa null. */
  talepleriOku(): Promise<readonly unknown[] | null>;
  /** Durum geçmişi görünümünün ham satırları; görünüm henüz yoksa null. */
  durumlariOku(): Promise<readonly unknown[] | null>;
  /** ortak.iterations satırları (programKapsami'nin girdisi). */
  iterasyonlar(): Promise<readonly IterasyonSatiri[]>;
  /** Okumayı izleme.import_log'a yazar (source gunluk, mode screen). */
  logYaz(log: KatilimAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type TalepYanitOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünümler dev'de yoksa ekran "veri yok" der, kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      talepler: TalepYanitBilgisi[];
      hatalar: TalepYanitOkumaHatasi[];
      /** Okumanın Türkiye günü. */
      bugun: Gun;
    };

export const TALEP_YANIT_HATASI_MESAJI =
  "Dijital Günlük'ten talep yanıtları okunamadı. Son okunan veri gösteriliyor.";

/**
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin; yoksa hiçbir şey okunmaz, log yazılmaz.
 *   2. Talep ve durum görünümleri okunur; biri yoksa "gorunum_yok".
 *   3. Program kapsamı ortak.iterations'tan bulunur.
 *   4. Satırlar doğrulanır, süzülür, geçmiş bağlanır, süre hesaplanır.
 *   5. Okuma import_log'a bir satır yazar.
 * Bir adım hata verirse "hata" döner; önceki veriyi tutmak çağıranın işi.
 */
export async function talepYanitlariniOku(
  b: TalepYanitBagimliliklari,
): Promise<TalepYanitOkumaSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
  } catch (hata) {
    okumaHatasiniKaydet("talep-yanit-izin", hata);
    return { durum: "hata", mesaj: TALEP_YANIT_HATASI_MESAJI };
  }

  const baslangic = simdi();
  try {
    const [talepHam, durumHam] = await Promise.all([
      b.talepleriOku(),
      b.durumlariOku(),
    ]);
    if (talepHam === null || durumHam === null) {
      return { durum: "gorunum_yok" };
    }

    const bugun = istanbulGunu(baslangic);
    const iterasyonlar = await b.iterasyonlar();
    const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
    const { talepler, hatalar, gecerliSatir } = talepYanitlariniDerle(
      talepHam,
      durumHam,
      kapsam,
    );
    await b.logYaz(talepYanitLogu(baslangic, simdi(), gecerliSatir, hatalar));

    return { durum: "tamam", talepler, hatalar, bugun };
  } catch (hata) {
    okumaHatasiniKaydet("talep-yanit-okuma", hata);
    return { durum: "hata", mesaj: TALEP_YANIT_HATASI_MESAJI };
  }
}
