import { z } from "zod";

import {
  istanbulGunu,
  type Etkinlik,
  type EtkinlikKaydi,
  type KayitDurumu,
} from "@/lib/devam";
import {
  dogrula,
  izinliDeger,
  kimlik,
  tarih,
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
import { DevamSayilari, type DevamSayisiOkuyucu } from "@/lib/devam-sayilari";

// Dijital Günlük'ten katılım okuma (T-1.1, US-1). Katılım Program İzleme'de
// tutulmaz (PO, 6 Aralık): ekran açılınca ve "Yenile"de
// gunluk.pizle_gunluk_katilim_v1 okunur. Bir satır = bir etkinlik × bir
// katılımcı. Sözleşme: divizyon-veri#135 (docs/gunluk/etkinlik-katilimi.md).
//
// Bu dosya saf mantıktır: satır doğrulama, durum eşlemesi, ortak katılımcı
// listesiyle eşleştirme ve okumanın sırası. Veritabanı işleri
// lib/supabase/gunluk-katilim-deposu.ts'te (server-only, service_role; K4).
// Devam oranı burada hesaplanmaz; lib/devam.ts'in etkinlik fonksiyonları
// buradan çıkan etkinlik ve kayıtlarla çağrılır.

/** Görünümün şeması ve adı. Aktiflik ayrı görünümdür (pizle_gunluk_v1). */
export const GUNLUK_SEMASI = "gunluk";
export const KATILIM_GORUNUMU = "pizle_gunluk_katilim_v1";

/** import_log ve unmatched_records'ta Günlük'ün kaynak adı. */
export const GUNLUK_KAYNAGI = "gunluk";

/**
 * Okuma izninin kaynağı: ortak.has_permission('izleme', kaynak, 'read').
 * Katalogda direktor'e verili. izleme.attendance kaldırılırken bu izin
 * katalogda kalmalı ya da yeniden adlandırılmalı (PR açıklamasında açık soru).
 */
export const KATILIM_IZIN_KAYNAGI = "attendance";

/**
 * Katılım durumları: görünümdeki kod → ekrandaki ad (PO, 5 ve 8 Aralık).
 * Katıldı = QR okutma; Online ve Mazeretli = program ekibi işaretler;
 * Katılmadı = kayıt yok (görünüm bitmiş etkinlikte türetir).
 * Devam oranındaki anlamları lib/devam.ts'te: Online katıldı, Mazeretli
 * katılmadı sayılır.
 */
export const KATILIM_DURUMLARI = {
  attended: "Katıldı",
  absent: "Katılmadı",
  excused: "Mazeretli",
  online: "Online",
} as const satisfies Record<KayitDurumu, string>;

const DURUM_KODLARI = Object.keys(KATILIM_DURUMLARI) as [
  KayitDurumu,
  ...KayitDurumu[],
];

/** Durum kodunun ekrandaki adı. */
export function durumAdi(durum: KayitDurumu): string {
  return KATILIM_DURUMLARI[durum];
}

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);
const secimli = <T extends z.ZodType>(sema: T) =>
  z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    sema.optional(),
  );
const eksikYaDa = (kod: HataKodu) => (s: { input?: unknown }) =>
  s.input === undefined ? "E01" : kod;

/**
 * Etkinlik kimliği: ortak.events.id (bigint). PostgREST sayı olarak döner;
 * büyük değerler metin gelebilir. Metne çevrilip taşınır (lib/devam.ts
 * Etkinlik.id). Eksikse E01, pozitif tam sayı değilse E02.
 */
const etkinlikKimligi = () =>
  zorunlu(
    z
      .union([z.number().int().positive(), z.string().regex(/^[1-9]\d*$/)], {
        error: eksikYaDa("E02"),
      })
      .transform(String),
  );

/** pizle_gunluk_katilim_v1'in bir satırı (dv#135'teki kolonlar). */
export const katilimSatiriSemasi = z.object({
  event_id: etkinlikKimligi(),
  event_title: secimli(z.string()),
  /**
   * Etkinlik türü. Eksikse satır atlanmaz: etkinlik listede kalır, türü
   * "Belirtilmemiş" görünür (T10.1). Katılım ve devam hesabı türe bakmaz.
   */
  event_kind: secimli(z.string()),
  /** Etkinliğin günü, Türkiye saatiyle (görünüm İstanbul günü verir). */
  event_date: zorunlu(tarih()),
  event_starts_at: zorunlu(zorunluMetin()),
  event_ends_at: secimli(z.string()),
  user_id: zorunlu(kimlik()),
  /** Kişinin etkinlik günündeki ekibi (ortak.squads.id); yoksa boş. */
  squad_id: secimli(z.union([z.number().int(), z.string()]).transform(String)),
  /** Dört değer dışındaki durum E04 (büyük/küçük harf farkı dahil). */
  status: zorunlu(izinliDeger(DURUM_KODLARI)),
  /** qr ya da manual; absent satırında boş. */
  source: secimli(z.string()),
  checked_in_at: secimli(z.string()),
});

export type KatilimSatiri = z.infer<typeof katilimSatiriSemasi>;

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface KatilimOkumaHatasi extends DogrulamaHatasi {
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Görünümün satırlarını doğrular. Geçersiz ya da zorunlu alanı eksik satır
 * T-1.2'nin hata koduyla rapora girer ve atlanır; diğer satırlar okunmaya
 * devam eder (AC-01.x, kart: "diğer kayıtların okunmasını engellemez").
 */
export function satirlariDogrula(ham: readonly unknown[]): {
  satirlar: KatilimSatiri[];
  hatalar: KatilimOkumaHatasi[];
} {
  const satirlar: KatilimSatiri[] = [];
  const hatalar: KatilimOkumaHatasi[] = [];
  ham.forEach((girdi, i) => {
    const sonuc = dogrula(katilimSatiriSemasi, girdi);
    if (sonuc.basarili) satirlar.push(sonuc.veri);
    else for (const h of sonuc.hatalar) hatalar.push({ ...h, sira: i + 1 });
  });
  return { satirlar, hatalar };
}

/** izleme.record_unmatched'e yazılacak kayıt (kaynak: gunluk). */
export interface EslesmeyenKatilimci {
  kaynak: typeof GUNLUK_KAYNAGI;
  /** Günlük'teki kullanıcı kimliği; kişi başına bir kayıt. */
  kaynakKayitKimligi: string;
  /** unmatched_records.field kısıtı: participant · team · sprint. */
  alan: "participant";
  /** unmatched_records.reason kısıtı: no_match · multiple_candidates. */
  neden: "no_match";
}

/** Ortak katılımcı listesinde karşılığı yok (unmatched_records.reason). */
export const ESLESMEYEN_NEDENI = "no_match";

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Satırları ortak katılımcı listesiyle (ortak.users) eşleştirir.
 * Listede olmayan kişinin kaydı devam hesabında sayılmaz (katilimciId null;
 * lib/devam.ts) ve kişi bir kez eşleşmeyen kayıt olarak döner (T-17.1).
 */
export function katilimcilarlaEslestir(
  satirlar: readonly KatilimSatiri[],
  ortakKatilimcilar: ReadonlySet<string>,
): { kayitlar: EtkinlikKaydi[]; eslesmeyenler: EslesmeyenKatilimci[] } {
  const eslesmeyen = new Set<string>();
  const kayitlar = satirlar.map((s): EtkinlikKaydi => {
    const eslesti = ortakKatilimcilar.has(s.user_id);
    if (!eslesti) eslesmeyen.add(s.user_id);
    return {
      katilimciId: eslesti ? s.user_id : null,
      etkinlikId: s.event_id,
      durum: s.status,
    };
  });
  const eslesmeyenler = [...eslesmeyen].map((kimlik): EslesmeyenKatilimci => ({
    kaynak: GUNLUK_KAYNAGI,
    kaynakKayitKimligi: kimlik,
    alan: "participant",
    neden: ESLESMEYEN_NEDENI,
  }));
  return { kayitlar, eslesmeyenler };
}

/** Ekranın etkinlik bilgisi: lib/devam.ts Etkinlik'e ad, tür ve saat eklenmiş hali. */
export interface GunlukEtkinligi extends Etkinlik {
  baslik: string | null;
  /** Dijital Günlük'ün atadığı tür (ortak.events.kind); eksikse null. */
  tur: string | null;
  /** Başlangıç anı (ISO, görünümdeki event_starts_at). */
  baslangic: string;
  /** Bitiş anı (ISO); eksikse null. */
  bitis: string | null;
  /** Günlük'te katılım satırı yok (ortak.events'ten eklendi); katılan bilinmez, 0 sayılmaz. */
  katilimKaydiYok?: true;
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Satırlardaki etkinlikler, tekil ve gün sırasıyla. Görünüm başarıyla
 * okunduğu için her etkinliğin senkronu başarılı sayılır.
 *
 * Süzme yok: görünüm "katılım alınmayan etkinlik" ayrımını henüz vermiyor;
 * hangi türlerin sayılacağı PO / Günlük kararı (PR açıklamasında açık soru).
 */
export function etkinlikleriCikar(
  satirlar: readonly KatilimSatiri[],
): GunlukEtkinligi[] {
  const etkinlikler = new Map<string, GunlukEtkinligi>();
  for (const s of satirlar) {
    if (etkinlikler.has(s.event_id)) continue;
    etkinlikler.set(s.event_id, {
      id: s.event_id,
      gun: s.event_date,
      senkronBasarili: true,
      baslik: s.event_title ?? null,
      tur: s.event_kind ?? null,
      baslangic: s.event_starts_at,
      bitis: s.event_ends_at ?? null,
    });
  }
  return [...etkinlikler.values()].sort(
    (a, b) => a.gun.localeCompare(b.gun) || Number(a.id) - Number(b.id),
  );
}

/**
 * Günlük görünümü yalnız katılım satırı olan etkinlikleri verir; takvimdeki
 * öteki etkinlikler (henüz başlamamış ya da katılım alınmamış, ör. Showcase)
 * Ortak Veri takviminden (ortak.events) eklenir (Beyin QA, 20 Aralık).
 * Eklenenler `katilimKaydiYok` taşır: katılan bilinmez, 0 sayılmaz.
 */
export function eksikEtkinlikleriEkle(
  etkinlikler: readonly GunlukEtkinligi[],
  olaylar: readonly {
    id: number;
    title: string;
    kind: string;
    starts_at: string;
    ends_at: string | null;
  }[],
): GunlukEtkinligi[] {
  const var_ = new Set(etkinlikler.map((e) => e.id));
  const ekler = olaylar
    .filter((o) => !var_.has(String(o.id)))
    .map((o) => ({
      id: String(o.id),
      gun: istanbulGunu(new Date(o.starts_at)),
      senkronBasarili: true,
      baslik: o.title,
      tur: o.kind,
      baslangic: o.starts_at,
      bitis: o.ends_at,
      katilimKaydiYok: true as const,
    }));
  return [...etkinlikler, ...ekler].sort(
    (a, b) => a.gun.localeCompare(b.gun) || Number(a.id) - Number(b.id),
  );
}

/** import_log'a yazılacak okuma özeti (mode: screen). */
export interface KatilimAktarimLogu {
  baslangic: Date;
  bitis: Date;
  sonuc: "success" | "partial" | "failed";
  islenen: number;
  reddedilen: number;
  /** Satır hataları; başarısız okumada nedeni (T-13.1). */
  hatalar: readonly (KatilimOkumaHatasi | OkumaHatasiKaydi)[];
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface KatilimOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', KATILIM_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Görünümün ham satırları; görünüm henüz yoksa null. */
  oku(): Promise<readonly unknown[] | null>;
  /** Verilen kimliklerden ortak.users'ta olanlar. */
  ortakKatilimcilar(kimlikler: readonly string[]): Promise<ReadonlySet<string>>;
  eslesmeyenleriYaz(kayitlar: readonly EslesmeyenKatilimci[]): Promise<void>;
  logYaz(log: KatilimAktarimLogu): Promise<void>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type KatilimOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm dev'de henüz yok (dv#135); ekran "veri yok" der, kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      etkinlikler: GunlukEtkinligi[];
      kayitlar: EtkinlikKaydi[];
      /** Doğrulanan satırlar (kişi düzeyi; yalnızca yetkili ekrana). */
      satirlar: KatilimSatiri[];
      hatalar: KatilimOkumaHatasi[];
      eslesmeyenSayisi: number;
    };

export const OKUMA_HATASI_MESAJI =
  "Dijital Günlük'ten katılım okunamadı. Son okunan veri gösteriliyor.";

/**
 * Okuma hatasını sunucu log'una yazar. Yalnızca aşama, hata kodu ve mesaj;
 * anahtar, satır ya da kişisel veri yazılmaz.
 */
export function okumaHatasiniKaydet(asama: string, hata: unknown): void {
  const kod =
    typeof hata === "object" && hata !== null && "code" in hata
      ? String((hata as { code: unknown }).code)
      : null;
  const mesaj = hata instanceof Error ? hata.message : String(hata);
  console.error("[gunluk-katilim] okuma hatası", { asama, kod, mesaj });
}

/**
 * @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta.
 *
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin (getClaims oturumuyla has_permission); yoksa hiçbir şey okunmaz.
 *   2. Görünüm service_role ile okunur; yoksa "gorunum_yok".
 *   3. Satırlar doğrulanır, geçersizler hata raporuna girer.
 *   4. Kişiler ortak listeyle eşleşir; eşleşmeyenler unmatched_records'a yazılır.
 *   5. Okuma import_log'a yazılır (source gunluk, mode screen). Başarısız
 *      okuma da "failed" ve nedeniyle yazılır; log yazılamaması okumayı
 *      durdurmaz (T-13.1).
 * Bir adım hata verirse "hata" döner; önceki veriyi tutmak çağıranın işi.
 */
export async function katilimiOku(
  b: KatilimOkumaBagimliliklari,
): Promise<KatilimOkumaSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  let izin: boolean;
  try {
    izin = await b.izinVar();
  } catch (hata) {
    okumaHatasiniKaydet("izin", hata);
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
  if (!izin) return { durum: "yetkisiz" };

  const baslangic = simdi();
  try {
    const ham = await b.oku();
    if (ham === null) return { durum: "gorunum_yok" };

    const { satirlar, hatalar } = satirlariDogrula(ham);
    const ortak = await b.ortakKatilimcilar([
      ...new Set(satirlar.map((s) => s.user_id)),
    ]);
    const { kayitlar, eslesmeyenler } = katilimcilarlaEslestir(satirlar, ortak);
    if (eslesmeyenler.length > 0) await b.eslesmeyenleriYaz(eslesmeyenler);

    const reddedilen = new Set(hatalar.map((h) => h.sira)).size;
    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc =
      reddedilen === 0 ? "success" : satirlar.length > 0 ? "partial" : "failed";
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, sonuc, bitis, reddedilen);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc,
        islenen: satirlar.length,
        reddedilen,
        hatalar,
      }),
    );

    return {
      durum: "tamam",
      etkinlikler: etkinlikleriCikar(satirlar),
      kayitlar,
      satirlar,
      hatalar,
      eslesmeyenSayisi: eslesmeyenler.length,
    };
  } catch (hata) {
    okumaHatasiniKaydet("okuma", hata);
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
        hatalar: [okumaHatasiKaydi("okuma", hata)],
      }),
    );
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
}

// ── Özet okuma (21 Aralık; Selçuk: ekranlar ham satır okumaz) ──────────────
// Hesap divizyon-veri'de (izleme.gunluk_*; docs/izleme/gunluk-ekran-ozetleri.md).
// Uygulamada kalanlar: izin, eşleşmeyen kayıt yazımı ve import_log.

/** izleme.gunluk_katilim_durumu(): okuma özeti. */
export interface KatilimDurumu {
  satir: number;
  /** ortak.users'ta karşılığı olmayan kişiler. */
  eslesmeyen: readonly string[];
}

/** izleme.gunluk_katilim_etkinlikleri() satırı. */
export interface KatilimEtkinligiSatiri {
  event_id: number | string;
  title: string | null;
  kind: string | null;
  event_date: string;
  starts_at: string;
  ends_at: string | null;
  katilan: number;
  eslesmeyen: number;
  katilan_ekipleri: (string | null)[];
}

export interface KatilimOzetiBagimliliklari {
  izinVar(): Promise<boolean>;
  /** Görünüm henüz yoksa null. */
  durum(): Promise<KatilimDurumu | null>;
  etkinlikler(): Promise<readonly KatilimEtkinligiSatiri[]>;
  devamSayilari: DevamSayisiOkuyucu;
  eslesmeyenleriYaz(kayitlar: readonly EslesmeyenKatilimci[]): Promise<void>;
  logYaz(log: KatilimAktarimLogu): Promise<void>;
  simdi?: () => Date;
}

export type KatilimOzeti =
  | { durum: "yetkisiz" }
  | { durum: "gorunum_yok" }
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      etkinlikler: GunlukEtkinligi[];
      eslesmeyenSayisi: number;
      /** Devam sayıları; istek boyunca paylaşılır (lib/devam-sayilari.ts). */
      sayilar: DevamSayilari;
    };

/** Etkinlik satırını ekranın etkinliğine çevirir. */
export function etkinlikSatiriniCevir(
  s: KatilimEtkinligiSatiri,
): GunlukEtkinligi {
  return {
    id: String(s.event_id),
    gun: s.event_date,
    senkronBasarili: true,
    baslik: s.title ?? null,
    tur: s.kind ?? null,
    baslangic: s.starts_at,
    bitis: s.ends_at ?? null,
  };
}

/**
 * Ekran açılışı ve "Yenile" için katılım özeti: izin, okuma özeti ve
 * etkinlikler; eşleşmeyenler unmatched_records'a, okuma import_log'a yazılır.
 * Sıra ve hata davranışı eski katilimiOku ile aynı.
 */
export async function katilimOzetiniOku(
  b: KatilimOzetiBagimliliklari,
): Promise<KatilimOzeti> {
  const simdi = b.simdi ?? (() => new Date());
  let izin: boolean;
  try {
    izin = await b.izinVar();
  } catch (hata) {
    okumaHatasiniKaydet("izin", hata);
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
  if (!izin) return { durum: "yetkisiz" };

  const baslangic = simdi();
  try {
    const [durum, satirlar] = await Promise.all([b.durum(), b.etkinlikler()]);
    if (durum === null) return { durum: "gorunum_yok" };
    const eslesmeyenler = durum.eslesmeyen.map(
      (kimlik): EslesmeyenKatilimci => ({
        kaynak: GUNLUK_KAYNAGI,
        kaynakKayitKimligi: kimlik,
        alan: "participant",
        neden: ESLESMEYEN_NEDENI,
      }),
    );
    if (eslesmeyenler.length > 0) await b.eslesmeyenleriYaz(eslesmeyenler);

    const bitis = simdi();
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, "success", bitis, 0);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc: "success",
        islenen: durum.satir,
        reddedilen: 0,
        hatalar: [],
      }),
    );
    return {
      durum: "tamam",
      etkinlikler: satirlar.map(etkinlikSatiriniCevir),
      eslesmeyenSayisi: eslesmeyenler.length,
      sayilar: new DevamSayilari(b.devamSayilari),
    };
  } catch (hata) {
    okumaHatasiniKaydet("okuma", hata);
    const bitis = simdi();
    okumaSonucunuKaydet(GUNLUK_KAYNAGI, "failed", bitis);
    await loguDene(GUNLUK_KAYNAGI, () =>
      b.logYaz({
        baslangic,
        bitis,
        sonuc: "failed",
        islenen: 0,
        reddedilen: 0,
        hatalar: [okumaHatasiKaydi("okuma", hata)],
      }),
    );
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }
}
