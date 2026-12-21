import { z } from "zod";

import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  dogrula,
  HATA_KODLARI,
  kimlik,
  tarih,
  zorunluMetin,
  type DogrulamaHatasi,
} from "@/lib/dogrulama";
import {
  ESLESMEYEN_NEDENI,
  GUNLUK_KAYNAGI,
  KATILIM_IZIN_KAYNAGI,
  okumaHatasiniKaydet,
  type EslesmeyenKatilimci,
  type KatilimAktarimLogu,
} from "@/lib/gunluk-katilim";
import {
  loguDene,
  okumaSonucunuKaydet,
  okumaHatasiKaydi,
} from "@/lib/okuma-logu";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";

// Dijital Günlük'ten aktiflik okuma (T-2.2, US-2-DG). Günlük verisi Program
// İzleme'ye kopyalanmaz (K4, AC-00.6): ekran açılınca ve "Yenile"de
// gunluk.pizle_gunluk_v1 okunur ve aktiflik o anda hesaplanır. Bir satır =
// bir günlük kaydı; kayıt metni, görsel ve T.C. kimlik no görünümde yoktur.
// Sözleşme: divizyon-veri docs/izleme/pizle_gunluk_v1-sozlesme.md (dv#41),
// görünüm dv#161. Kural belgesi: docs/kurallar/gunluk-aktiflik.md.
//
// Bu dosya saf mantıktır: satır doğrulama, program günü kontrolü, aktiflik
// hesabı, rol bazlı kişi verisi süzme ve okumanın sırası. Veritabanı işleri
// lib/supabase/gunluk-aktiflik-deposu.ts'te (server-only, service_role; K4).

/** Görünümün adı. Şema ve kaynak adı katılım okumasıyla aynıdır (gunluk). */
export const AKTIFLIK_GORUNUMU = "pizle_gunluk_v1";

/**
 * Okuma izninin kaynağı: ortak.has_permission('izleme', kaynak, 'read').
 * Katalogda aktiflik için ayrı bir kaynak yok; katılım izni (direktor'e
 * verili) kullanılır. Ayrı kaynak istenirse divizyon-veri'de eklenmeli
 * (PR açıklamasında açık soru).
 */
export const AKTIFLIK_IZIN_KAYNAGI = KATILIM_IZIN_KAYNAGI;

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

/** pizle_gunluk_v1'in bir satırı: üç alan, içerik yok. */
export const aktiflikSatiriSemasi = z.object({
  /** Kullanıcı kimlik no = ortak katılımcı kimliği (ortak.users.id). */
  user_id: zorunlu(kimlik()),
  /** Kaydın günü (Europe/Istanbul günü, entries.entry_date). */
  entry_day: zorunlu(tarih()),
  created_at: zorunlu(zorunluMetin()),
  /**
   * Silinme zamanı (T-2.4, divizyon-veri#213). Günlük'te silme mantıksaldır;
   * silinen girdi görünümden çıkmaz, bu alan dolu gelir. Silme özelliği
   * gelene kadar hep boş (null). Alan yoksa da boş sayılır; doluysa metin
   * olmalı (E02).
   */
  deleted_at: z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    z.string({ error: "E02" }).optional(),
  ),
});

export type AktiflikSatiri = z.infer<typeof aktiflikSatiriSemasi>;

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface AktiflikOkumaHatasi extends DogrulamaHatasi {
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/** Aktiflik hesabına girecek kayıt: doğrulanmış, silinmemiş, program gününde. */
export interface AktiflikKaydi {
  kullaniciId: string;
  gun: Gun;
}

/**
 * Girdi sayısına girecek kayıt (T-2.4): doğrulanmış, silinmemiş, gelecek
 * tarihli değil. Program günü olsun olmasın.
 */
export interface GirdiKaydi extends AktiflikKaydi {
  /** Gün ortak program takviminde mi (programGunleriniSec). */
  programGunu: boolean;
}

export interface SatirDogrulamaSonucu {
  /** Aktiflik hesabına girenler (yalnızca program günleri). */
  kayitlar: AktiflikKaydi[];
  /** Girdi sayısına girenler (program günü olsun olmasın). */
  girdiler: GirdiKaydi[];
  hatalar: AktiflikOkumaHatasi[];
  /** Hiçbir hesaba girmeyen hatalı satır sayısı (E01–E03, E13). */
  reddedilen: number;
  /** Silinme zamanı dolu, hesaplara girmeyen satır sayısı. */
  silinen: number;
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Görünümün satırlarını doğrular ve program takvimiyle karşılaştırır.
 *
 * - Zorunlu alanı eksik ya da biçimi hatalı satır T-1.2'nin kodlarıyla
 *   (E01, E02, E03) rapora girer, hiçbir hesaba girmez.
 * - Silinme zamanı dolu satır (T-2.4) hiçbir hesaba girmez; hata değildir.
 * - Kaydın günü bugünden (Türkiye saatiyle) sonraysa E13; hiçbir hesaba girmez.
 * - Kaydın günü program takviminde yoksa E12 rapora girer (T-2.2); girdi
 *   yine girdi sayısına "program dışı" olarak girer, aktifliğe girmez (T-2.4).
 *
 * Kaydın günü entry_day'dir: Günlük'te kayıt yalnızca bugünün tarihiyle
 * yazılır, yani entry_day girdinin yazıldığı Türkiye günüdür (divizyon-veri
 * docs/gunluk/program-sprint-ekip-sozlesmesi.md).
 *
 * Hatalı satır atlanır; diğer satırlar hesaplanmaya devam eder. Bir satırın
 * bütün hataları birlikte raporlanır. Satırda başka alan varsa taşınmaz
 * (kayıt içeriği okunmaz).
 */
export function satirlariDogrula(
  ham: readonly unknown[],
  programGunleri: ReadonlySet<Gun>,
  bugun: Gun,
): SatirDogrulamaSonucu {
  const sonucu: SatirDogrulamaSonucu = {
    kayitlar: [],
    girdiler: [],
    hatalar: [],
    reddedilen: 0,
    silinen: 0,
  };
  ham.forEach((girdi, i) => {
    const sira = i + 1;
    const sonuc = dogrula(aktiflikSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) sonucu.hatalar.push({ ...h, sira });
      sonucu.reddedilen++;
      return;
    }
    if (sonuc.veri.deleted_at !== undefined) {
      sonucu.silinen++;
      return;
    }
    const takvimHatalari = programTakvimiKontrolu(
      sonuc.veri.entry_day,
      programGunleri,
      bugun,
    );
    for (const h of takvimHatalari) sonucu.hatalar.push({ ...h, sira });
    if (takvimHatalari.some((h) => h.kod === "E13")) {
      sonucu.reddedilen++;
      return;
    }
    const kayit = {
      kullaniciId: sonuc.veri.user_id,
      gun: sonuc.veri.entry_day,
    };
    const programGunu = takvimHatalari.length === 0;
    sonucu.girdiler.push({ ...kayit, programGunu });
    if (programGunu) sonucu.kayitlar.push(kayit);
  });
  return sonucu;
}

/** Bir kişinin bir gündeki girdi sayısı (T-2.4; kişi düzeyi veri). */
export interface GirdiSayisi {
  kullaniciId: string;
  gun: Gun;
  /** O gün yazdığı, silinmemiş girdi sayısı. */
  girdiSayisi: number;
  /** false: gün ortak program takviminde yok ("program dışı"). */
  programGunu: boolean;
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Kişi ve gün başına silinmemiş girdi sayısı; kişi, sonra gün sırasıyla.
 * Program günü olsun olmasın her girdi sayılır. Girdi sayısı aktifliği
 * etkilemez: aynı gündeki üç girdi aktiflikte bir kişidir.
 */
export function girdiSayilariniHesapla(
  girdiler: readonly GirdiKaydi[],
): GirdiSayisi[] {
  const sayilar = new Map<string, GirdiSayisi>();
  for (const { kullaniciId, gun, programGunu } of girdiler) {
    const anahtar = `${kullaniciId}|${gun}`;
    const mevcut = sayilar.get(anahtar);
    if (mevcut) mevcut.girdiSayisi++;
    else
      sayilar.set(anahtar, { kullaniciId, gun, girdiSayisi: 1, programGunu });
  }
  return [...sayilar.values()].sort(
    (a, b) =>
      a.kullaniciId.localeCompare(b.kullaniciId) || a.gun.localeCompare(b.gun),
  );
}

/** ortak.iterations satırı (programKapsami'nin girdisi). */
export interface IterasyonSatiri {
  id: number;
  name?: string | null;
  starts_on: string;
  ends_on: string;
}

/** ortak.events satırı. */
export interface EtkinlikSatiri {
  id: number | string;
  iteration_id: number | null;
  starts_at: string;
}

/**
 * Program günleri: bugünkü programın (bitişik iterasyon zinciri,
 * programKapsami) etkinliklerinin Türkiye günleri. Katılım ekranlarıyla aynı
 * dönem kuralı (Selçuk, 10 Aralık; T-1.1): seed iterasyonları (zincire bitişik
 * değil) ve iterasyonsuz etkinlikler (ör. showcase) program günü değildir.
 * Program yoksa boş küme.
 */
export function programGunleriniSec(
  iterasyonlar: readonly IterasyonSatiri[],
  etkinlikler: readonly EtkinlikSatiri[],
  bugun: Gun,
): Set<Gun> {
  const kapsam = programKapsami(iterasyonlar.map(iterasyondanProgram), bugun);
  const programda = programEtkinlikleri(kapsam, etkinlikler);
  return new Set(
    etkinlikler
      .filter((e) => programda.has(String(e.id)))
      .map((e) => istanbulGunu(new Date(e.starts_at))),
  );
}

/** Günün program takvimindeki yeri: E12 (takvimde yok), E13 (gelecek). */
export function programTakvimiKontrolu(
  gun: Gun,
  programGunleri: ReadonlySet<Gun>,
  bugun: Gun,
): DogrulamaHatasi[] {
  const hatalar: DogrulamaHatasi[] = [];
  if (!programGunleri.has(gun)) {
    hatalar.push({ alan: "entry_day", kod: "E12", mesaj: HATA_KODLARI.E12 });
  }
  if (gun > bugun) {
    hatalar.push({ alan: "entry_day", kod: "E13", mesaj: HATA_KODLARI.E13 });
  }
  return hatalar;
}

/** Bir günün aktiflik sonucu. */
export interface GunlukAktiflikGunu {
  gun: Gun;
  /** O gün en az bir kaydı olan kişi sayısı; aynı kişi bir kez sayılır. */
  aktifKisiSayisi: number;
}

/** Bir kişinin aktif olduğu günler (kişi düzeyi veri). */
export interface KisiAktifligi {
  /** Günlük'teki kullanıcı kimliği. */
  kullaniciId: string;
  /** ortak.users'ta eşleştiyse true; eşleşmeyen kişi de aktiflikte sayılır. */
  eslesti: boolean;
  /** Aktif olduğu günler, eskiden yeniye. */
  gunler: Gun[];
}

export interface AktiflikHesabi {
  /** Günlere göre aktif kişi sayısı, eskiden yeniye. Kişi bilgisi içermez. */
  gunler: GunlukAktiflikGunu[];
  /** Kişi düzeyi: kimlik sırasıyla. Yetkisiz rolde sunucuda boşaltılır. */
  kisiler: KisiAktifligi[];
  /** Ortak listede karşılığı olmayan, tekil kişi sayısı. */
  eslesmeyenler: EslesmeyenKatilimci[];
}

function kumeyeEkle<K, V>(harita: Map<K, Set<V>>, anahtar: K, deger: V): void {
  const kume = harita.get(anahtar);
  if (kume) kume.add(deger);
  else harita.set(anahtar, new Set([deger]));
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Kayıtlardan aktifliği hesaplar.
 *
 * - Kişinin o gün en az bir kaydı varsa o gün aktiftir; aynı gün birden çok
 *   kayıt bir kez sayılır. Gizli kayıtlar da sayılır (içerik zaten yok).
 * - O gün kaydı olmayan kişi o gün aktif sayılmaz.
 * - Ortak katılımcı listesinde olmayan kimliğin kaydı atılmaz; aktiflik
 *   hesabına girer ve kişi başına bir kez eşleşmeyen olarak döner (T-17.1).
 * - Bir günün aktif kişi sayısı, o gün aktif sayılan kişi sayısıdır.
 * - Görünümde silinen kayıt olmadığı için bir sonraki okumada hesaptan düşer;
 *   hiçbir şey saklanmaz, pasife çekme yoktur.
 */
export function aktifligiHesapla(
  kayitlar: readonly AktiflikKaydi[],
  ortakKatilimcilar: ReadonlySet<string>,
): AktiflikHesabi {
  const kisiGunleri = new Map<string, Set<Gun>>();
  const gunKisileri = new Map<Gun, Set<string>>();
  for (const { kullaniciId, gun } of kayitlar) {
    kumeyeEkle(kisiGunleri, kullaniciId, gun);
    kumeyeEkle(gunKisileri, gun, kullaniciId);
  }

  const gunler = [...gunKisileri]
    .map(([gun, kisiler]): GunlukAktiflikGunu => ({
      gun,
      aktifKisiSayisi: kisiler.size,
    }))
    .sort((a, b) => a.gun.localeCompare(b.gun));

  const kisiler = [...kisiGunleri]
    .map(([kullaniciId, g]): KisiAktifligi => ({
      kullaniciId,
      eslesti: ortakKatilimcilar.has(kullaniciId),
      gunler: [...g].sort(),
    }))
    .sort((a, b) => a.kullaniciId.localeCompare(b.kullaniciId));

  const eslesmeyenler = eslesmeyenKayitlari(
    kisiler.map((k) => k.kullaniciId),
    ortakKatilimcilar,
  );

  return { gunler, kisiler, eslesmeyenler };
}

/** Ortak listede olmayan kimlikler, kişi başına bir eşleşmeyen kayıt. */
export function eslesmeyenKayitlari(
  kimlikler: Iterable<string>,
  ortakKatilimcilar: ReadonlySet<string>,
): EslesmeyenKatilimci[] {
  return [...new Set(kimlikler)]
    .filter((k) => !ortakKatilimcilar.has(k))
    .map((k): EslesmeyenKatilimci => ({
      kaynak: GUNLUK_KAYNAGI,
      kaynakKayitKimligi: k,
      alan: "participant",
      neden: ESLESMEYEN_NEDENI,
    }));
}

/**
 * Kişi düzeyi veriyi (kisiler) rol yetkisine göre sunucuda süzer. Yetkisiz
 * role yalnızca günlük toplam sayılar gider; kimlik listesi gitmez (AGENTS.md).
 */
export function kisiVerisiniSuz(
  hesap: AktiflikHesabi,
  kisiGorebilir: boolean,
): Pick<AktiflikHesabi, "gunler" | "kisiler"> {
  return {
    gunler: hesap.gunler,
    kisiler: kisiGorebilir ? hesap.kisiler : [],
  };
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface AktiflikOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', AKTIFLIK_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Kişi düzeyindeki kisiler alanını görebilir mi (rol matrisi). */
  kisiGorebilir(): Promise<boolean>;
  /** Görünümün ham satırları; görünüm henüz yoksa null. */
  oku(): Promise<readonly unknown[] | null>;
  /** Bugünkü programın günleri (programGunleriniSec; Türkiye günü). */
  programGunleri(bugun: Gun): Promise<ReadonlySet<Gun>>;
  /** Verilen kimliklerden ortak.users'ta olanlar. */
  ortakKatilimcilar(kimlikler: readonly string[]): Promise<ReadonlySet<string>>;
  eslesmeyenleriYaz(kayitlar: readonly EslesmeyenKatilimci[]): Promise<void>;
  /** Günlük'ün açık (status = unmatched, field = participant) kayıt kimlikleri. */
  acikEslesmeyenler(): Promise<readonly string[]>;
  /** Kişisi artık bulunan kayıtları izleme.mark_unmatched_matched ile kapatır. */
  eslesenleriIsaretle(kimlikler: readonly string[]): Promise<void>;
  logYaz(log: KatilimAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type AktiflikOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm dev'de yoksa ekran "veri yok" der, kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      gunler: GunlukAktiflikGunu[];
      kisiler: KisiAktifligi[];
      hatalar: AktiflikOkumaHatasi[];
      eslesmeyenSayisi: number;
      /**
       * Kişi ve gün başına silinmemiş girdi sayısı, program günü olsun
       * olmasın (T-2.4). Kişi düzeyi; yetkisiz rolde boş.
       */
      girdiler: GirdiSayisi[];
      /** Ortak program takvimindeki günler, eskiden yeniye (T-2.3). */
      programGunleri: Gun[];
      /** Okumanın Türkiye günü; gelecek gün buna göre ayrılır. */
      bugun: Gun;
    };

export const OKUMA_HATASI_MESAJI =
  "Dijital Günlük'ten aktiflik okunamadı. Son okunan veri gösteriliyor.";

/** Bir istekte sorulacak kimlikler; tekil ve sıralı. */
function tekilKimlikler(kayitlar: readonly AktiflikKaydi[]): string[] {
  return [...new Set(kayitlar.map((k) => k.kullaniciId))];
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin (getClaims oturumuyla has_permission); yoksa hiçbir şey okunmaz.
 *   2. Görünüm service_role ile okunur; yoksa "gorunum_yok".
 *   3. Satırlar doğrulanır, program takvimiyle karşılaştırılır; hatalılar
 *      hata raporuna girer.
 *   4. Aktiflik hesaplanır; ortak listede olmayan kişiler unmatched_records'a
 *      yazılır. Daha önce eşleşmeyen yazılıp artık ortak listede bulunan
 *      kişilerin kayıtları matched olarak işaretlenir (T-17.1).
 *   5. Kişi düzeyi veri rol matrisine göre sunucuda süzülür.
 *   6. Okuma import_log'a yazılır (source gunluk, mode screen). Başarısız
 *      okuma da "failed" ve nedeniyle yazılır; log yazılamaması okumayı
 *      durdurmaz (T-13.1).
 * Bir adım hata verirse "hata" döner; önceki veriyi tutmak çağıranın işi.
 */
export async function gunlukAktifliginiOku(
  b: AktiflikOkumaBagimliliklari,
): Promise<AktiflikOkumaSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  let kisiIzni: boolean;
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
    kisiIzni = await b.kisiGorebilir();
  } catch (hata) {
    okumaHatasiniKaydet("aktiflik-izin", hata);
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }

  const baslangic = simdi();
  try {
    const ham = await b.oku();
    if (ham === null) return { durum: "gorunum_yok" };

    const bugun = istanbulGunu(baslangic);
    const programGunleri = await b.programGunleri(bugun);
    const { kayitlar, girdiler, hatalar, reddedilen } = satirlariDogrula(
      ham,
      programGunleri,
      bugun,
    );
    // Program dışı güne yazan kişi de eşleştirilir (girdiler ⊇ kayitlar).
    const kimlikler = tekilKimlikler(girdiler);
    const ortak =
      kimlikler.length > 0
        ? await b.ortakKatilimcilar(kimlikler)
        : new Set<string>();
    const hesap = aktifligiHesapla(kayitlar, ortak);
    const eslesmeyenler = eslesmeyenKayitlari(kimlikler, ortak);
    if (eslesmeyenler.length > 0) {
      await b.eslesmeyenleriYaz(eslesmeyenler);
    }
    if (ortak.size > 0) {
      const kapanacak = (await b.acikEslesmeyenler()).filter((k) =>
        ortak.has(k),
      );
      if (kapanacak.length > 0) await b.eslesenleriIsaretle(kapanacak);
    }

    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc =
      reddedilen === 0 ? "success" : girdiler.length > 0 ? "partial" : "failed";
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, sonuc, bitis, reddedilen);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc,
        islenen: girdiler.length,
        reddedilen,
        hatalar,
      }),
    );

    return {
      durum: "tamam",
      ...kisiVerisiniSuz(hesap, kisiIzni),
      hatalar,
      eslesmeyenSayisi: eslesmeyenler.length,
      girdiler: kisiIzni ? girdiSayilariniHesapla(girdiler) : [],
      programGunleri: [...programGunleri].sort(),
      bugun,
    };
  } catch (hata) {
    okumaHatasiniKaydet("aktiflik-okuma", hata);
    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc = "failed";
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, sonuc, bitis);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc,
        islenen: 0,
        reddedilen: 0,
        hatalar: [okumaHatasiKaydi("aktiflik-okuma", hata)],
      }),
    );
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
}

// ── Özet okuma (21 Aralık; Selçuk: ekranlar ham satır okumaz) ──────────────
// Hesap divizyon-veri'de (izleme.gunluk_aktiflik_ozeti). Uygulamada kalanlar:
// izin, kişi düzeyi süzgeç, eşleşmeyen kayıt yazımı ve import_log.

/** izleme.gunluk_aktiflik_ozeti() sonucu. */
export interface AktiflikOzeti {
  islenen: number;
  reddedilen: number;
  hatalar: { kod: "E01" | "E12" | "E13"; gun: Gun | null; adet: number }[];
  gunler: { gun: Gun; aktif_kisi: number }[];
  kisiler: { id: string; eslesti: boolean; gunler: Gun[] }[];
  eslesmeyen: string[];
}

export interface AktiflikOzetiBagimliliklari extends Omit<
  AktiflikOkumaBagimliliklari,
  "oku" | "ortakKatilimcilar"
> {
  /** Görünüm ya da fonksiyon henüz yoksa null. */
  ozet(
    programGunleri: readonly Gun[],
    bugun: Gun,
  ): Promise<AktiflikOzeti | null>;
}

/**
 * Ekran açılışı ve "Yenile" için aktiflik özeti. Sıra ve hata davranışı eski
 * gunlukAktifliginiOku ile aynı; kişi ve gün başına girdi sayısı (girdiler)
 * artık tek kişi için ayrı okunur (gunluk_kisi_girdileri), burada boştur.
 */
export async function aktiflikOzetiniOku(
  b: AktiflikOzetiBagimliliklari,
): Promise<AktiflikOkumaSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  let kisiIzni: boolean;
  try {
    if (!(await b.izinVar())) return { durum: "yetkisiz" };
    kisiIzni = await b.kisiGorebilir();
  } catch (hata) {
    okumaHatasiniKaydet("aktiflik-izin", hata);
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }

  const baslangic = simdi();
  try {
    const bugun = istanbulGunu(baslangic);
    const programGunleri = [...(await b.programGunleri(bugun))].sort();
    const ozet = await b.ozet(programGunleri, bugun);
    if (ozet === null) return { durum: "gorunum_yok" };

    const eslesmeyenler = eslesmeyenKayitlari(ozet.eslesmeyen, new Set());
    if (eslesmeyenler.length > 0) await b.eslesmeyenleriYaz(eslesmeyenler);
    const eslesen = new Set(
      ozet.kisiler.filter((k) => k.eslesti).map((k) => k.id),
    );
    if (eslesen.size > 0) {
      const kapanacak = (await b.acikEslesmeyenler()).filter((k) =>
        eslesen.has(k),
      );
      if (kapanacak.length > 0) await b.eslesenleriIsaretle(kapanacak);
    }

    const hatalar: AktiflikOkumaHatasi[] = ozet.hatalar.map((h) => ({
      alan: h.kod === "E01" ? "" : "entry_day",
      kod: h.kod,
      mesaj: `${HATA_KODLARI[h.kod]} (${h.gun ?? "gün yok"}: ${h.adet} kayıt)`,
      sira: 0,
    }));
    const bitis = simdi();
    const sonuc =
      ozet.reddedilen === 0
        ? "success"
        : ozet.islenen > 0
          ? "partial"
          : "failed";
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, sonuc, bitis, ozet.reddedilen);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc,
        islenen: ozet.islenen,
        reddedilen: ozet.reddedilen,
        hatalar,
      }),
    );

    return {
      durum: "tamam",
      gunler: ozet.gunler.map((g) => ({
        gun: g.gun,
        aktifKisiSayisi: g.aktif_kisi,
      })),
      kisiler: kisiIzni
        ? ozet.kisiler.map((k) => ({
            kullaniciId: k.id,
            eslesti: k.eslesti,
            gunler: k.gunler,
          }))
        : [],
      hatalar,
      eslesmeyenSayisi: eslesmeyenler.length,
      girdiler: [],
      programGunleri,
      bugun,
    };
  } catch (hata) {
    okumaHatasiniKaydet("aktiflik-okuma", hata);
    const bitis = simdi();
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, "failed", bitis);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc: "failed",
        islenen: 0,
        reddedilen: 0,
        hatalar: [okumaHatasiKaydi("aktiflik-okuma", hata)],
      }),
    );
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
}
