import { z } from "zod";

import {
  dogrula,
  izinliDeger,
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

// Marketplace'ten ürün okuma (T-4.3) ve sprint/ekip eşleştirme (T-4.4).
// Ürünler Program İzleme'ye kopyalanmaz (K4): ekran açılınca ve "Yenile"de
// marketplace.pizle_marketplace_v1 okunur.
// Sözleşme: divizyon-veri 20261211043200_marketplace_izleme_gorunumu.sql (dv#156);
// product_path ve is_past_period 20261211055900_marketplace_past_period.sql (dv#180);
// kategori, platform, teknoloji ve görsel alanları 20261218144500_marketplace_pizle_urun_karti.sql (dv#302).
// Eşleştirme kuralı: docs/kurallar/marketplace-eslestirme.md.
//
// Bu dosya saf mantıktır: satır doğrulama, durum eşlemesi, ortak katılımcı ve
// sprint listeleriyle eşleştirme, rol bazlı kişi verisi süzme ve okuma sırası.
// Veritabanı işleri lib/supabase/marketplace-deposu.ts'te (server-only,
// service_role; K4).

/** Görünümün şeması ve adı. */
export const MARKETPLACE_SEMASI = "marketplace";
export const MARKETPLACE_GORUNUMU = "pizle_marketplace_v1";

/** import_log ve unmatched_records'ta Marketplace'in kaynak adı. */
export const MARKETPLACE_KAYNAGI = "marketplace";

/**
 * Okuma izninin kaynağı: ortak.has_permission('izleme', kaynak, 'read').
 * Katalogda henüz tanımlı değilse divizyon-veri'de direktor rolüne eklenmeli
 * (PR açıklamasında açık soru olarak not düşülür).
 */
export const MARKETPLACE_IZIN_KAYNAGI = "marketplace";

/**
 * Görünümün döndüğü ürün durumları (where status in ('published', 'archived')).
 */
export const URUN_DURUMLARI = {
  published: "Yayımlandı",
  archived: "Arşivlendi",
} as const;

export type UrunDurumu = keyof typeof URUN_DURUMLARI;

const DURUM_KODLARI = Object.keys(URUN_DURUMLARI) as [
  UrunDurumu,
  ...UrunDurumu[],
];

/** Durum kodunun ekrandaki adı. */
export function urunDurumAdi(durum: UrunDurumu): string {
  return URUN_DURUMLARI[durum];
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
 * Sprint kimliği: ortak.sprints.id (bigint, nullable).
 * PostgREST sayı ya da büyük değerde metin dönebilir. Boşsa null, pozitif
 * tam sayı değilse E02.
 */
const sprintKimligi = () =>
  z.preprocess(
    (d) => (d === null || d === undefined || d === "" ? null : d),
    z.union(
      [
        z.null(),
        z.number().int().positive(),
        z
          .string()
          .regex(/^[1-9]\d*$/)
          .transform(Number),
      ],
      { error: "E02" },
    ),
  );

/**
 * Üye kimlikleri: sıralı UUID dizisi (üyesiz üründe boş dizi).
 * Eksik ya da null ise E01; dizi değilse ya da geçersiz UUID içeriyorsa E02.
 */
const uyeKimlikleriSemasi = () =>
  zorunlu(
    z.array(kimlik(), {
      error: eksikYaDa("E02"),
    }),
  );

/**
 * Ürünün Marketplace'teki göreli yolu (/showcase/{slug}); slug yoksa null.
 * "/" ile başlamayan yol E02.
 */
const urunYolu = () =>
  secimli(z.string({ error: "E02" }).regex(/^\/\S*$/, { error: "E02" }));

/**
 * Geçmiş dönem ürünü (T-4.6). Hesabı Marketplace yapar (dv#180): Program
 * Ekibi'nin 2024–2025 işareti ya da published_at < programın başlangıcı
 * (bitişik iterasyon zinciri, lib/program-secimi.ts ile aynı kural). Burada
 * yeniden hesaplanmaz.
 */
const gecmisDonemSemasi = () => zorunlu(z.boolean({ error: eksikYaDa("E02") }));

/**
 * Metin listesi (platform, teknoloji, galeri anahtarları; E4-T09, dv#302).
 * Görünüm boşta boş dizi döner; null da boş sayılır. Dizi değilse E02.
 */
const metinListesi = () =>
  z.preprocess(
    (d) => (d === null || d === undefined ? [] : d),
    z.array(z.string({ error: "E02" }), { error: "E02" }),
  );

/** Ürün kartında en çok gösterilen teknoloji etiketi (E4-T09). */
export const EN_COK_ETIKET = 5;

/** marketplace.pizle_marketplace_v1'in bir satırı (dv#156 + dv#180 + dv#302, 17 kolon). */
export const marketplaceUrunSatiriSemasi = z.object({
  product_id: zorunlu(kimlik()),
  name: zorunlu(zorunluMetin()),
  maturity: secimli(zorunluMetin()),
  source: secimli(zorunluMetin()),
  sprint_id: sprintKimligi(),
  member_user_ids: uyeKimlikleriSemasi(),
  published_at: secimli(zorunluMetin()),
  status: zorunlu(izinliDeger(DURUM_KODLARI)),
  updated_at: zorunlu(zorunluMetin()),
  product_path: urunYolu(),
  is_past_period: gecmisDonemSemasi(),
  // E4-T09 (dv#302): kategori kodu ve adı boşsa null; listeler boşsa [].
  category: secimli(zorunluMetin()),
  category_label: secimli(zorunluMetin()),
  platform_labels: metinListesi(),
  technology_labels: metinListesi(),
  cover_image_key: secimli(zorunluMetin()),
  gallery_image_keys: metinListesi(),
});

export type MarketplaceUrunSatiri = z.infer<typeof marketplaceUrunSatiriSemasi>;

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface MarketplaceOkumaHatasi extends DogrulamaHatasi {
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Görünümün satırlarını doğrular. Geçersiz ya da zorunlu alanı eksik satır
 * sabit hata koduyla rapora girer ve atlanır; diğer satırlar okunmaya devam eder.
 */
export function satirlariDogrula(ham: readonly unknown[]): {
  satirlar: MarketplaceUrunSatiri[];
  hatalar: MarketplaceOkumaHatasi[];
} {
  const satirlar: MarketplaceUrunSatiri[] = [];
  const hatalar: MarketplaceOkumaHatasi[] = [];
  ham.forEach((girdi, i) => {
    const sonuc = dogrula(marketplaceUrunSatiriSemasi, girdi);
    if (sonuc.basarili) satirlar.push(sonuc.veri);
    else for (const h of sonuc.hatalar) hatalar.push({ ...h, sira: i + 1 });
  });
  return { satirlar, hatalar };
}

/** Ortak listede karşılığı yok (unmatched_records.reason). */
export const ESLESMEYEN_NEDENI = "no_match";

/** Sprint bağlantısının zorunlu olduğu ürün kaynağı (T-4.4). */
export const SPRINT_ZORUNLU_KAYNAK = "sprint_case";

/** izleme.record_unmatched'e yazılacak kayıt (kaynak: marketplace). */
export interface EslesmeyenMarketplaceKaydi {
  kaynak: typeof MARKETPLACE_KAYNAGI;
  /** Marketplace'teki üye UUID'si, sprint kimliği ya da sprint'i eksik ürün kimliği. */
  kaynakKayitKimligi: string;
  /** unmatched_records.field kısıtı: participant · team · sprint. */
  alan: "participant" | "sprint";
  /** unmatched_records.reason kısıtı: no_match · multiple_candidates. */
  neden: typeof ESLESMEYEN_NEDENI;
}

/**
 * Ürünün bir ekip üyesi (T-4.4). ortak.users'ta bulunmayan üye atılmaz;
 * eşleşmeyen üye bilgisi kaynakKimlik ile korunur ve unmatched_records'a yazılır.
 */
export interface MarketplaceUrunUyesi {
  /** Marketplace görünümünden gelen kullanıcı kimliği. */
  kaynakKimlik: string;
  /** ortak.users'ta eşleştiyse katılımcı kimliği; eşleşmediyse null. */
  katilimciId: string | null;
  eslesti: boolean;
}

/** Ürünün ortak.sprints ile eşleşme durumu (T-4.4). */
export type SprintEslesmeDurumu = "eslesti" | "eslesmedi" | "yok";

/** Panelin kullanacağı dönüştürülmüş Marketplace ürünü. */
export interface MarketplaceUrunu {
  id: string;
  ad: string;
  olgunluk: string | null;
  kaynak: string | null;
  sprintId: number | null;
  sprintEslesme: SprintEslesmeDurumu;
  /**
   * Ürünün tüm ekip üyeleri (eşleşen ve eşleşmeyenler birlikte; kişi düzeyi veri).
   * Yetkisiz rolde sunucuda boşaltılır.
   */
  uyeler: readonly MarketplaceUrunUyesi[];
  /** Ortak katılımcı listesiyle eşleşmiş üye kimlikleri (kişi düzeyi veri). */
  uyeKimlikleri: readonly string[];
  /** İlk yayın tarihi (published_at; Yankı, 9 Aralık). */
  ilkYayinTarihi: string | null;
  durum: UrunDurumu;
  /** Marketplace'teki göreli yol (/showcase/{slug}); slug yoksa null. */
  urunYolu: string | null;
  /**
   * Ürün sayfasının tam adresi: ortamın Marketplace adresi + urunYolu.
   * Yol ya da adres yoksa null; ekran ürün adını bağlantısız gösterir.
   */
  baglanti: string | null;
  /**
   * Geçmiş dönem ürünü (is_past_period). true ise ürün listede
   * GECMIS_DONEM_ETIKETI ile görünür, yayın sayılarına girmez.
   */
  gecmisDonem: boolean;
  guncellemeTarihi: string;
  /** Kategorinin görünen adı (Web, Mobil…); kategori boşsa null (ekranda hiçbir şey yazmaz). */
  kategori: string | null;
  /** Platform adları, Marketplace'in sırasıyla. */
  platformlar: readonly string[];
  /** Teknoloji etiketleri, en çok EN_COK_ETIKET. */
  teknolojiler: readonly string[];
  /**
   * Görsellerin depo anahtarları: önce kapak, sonra galeri sırasıyla.
   * Görseller kopyalanmaz; ekran bunları sunucuda süreli bağlantıya çevirir.
   */
  gorselAnahtarlari: readonly string[];
}

export interface EslestirmeListeleri {
  ortakKatilimcilar: ReadonlySet<string>;
  ortakSprintler: ReadonlySet<number>;
  /** Ortamın Marketplace adresi (MARKETPLACE_SITE_URL); tanımlı değilse null. */
  siteAdresi?: string | null;
}

/** Listede geçmiş dönem ürününün etiketi (T-4.6). */
export const GECMIS_DONEM_ETIKETI = "Geçmiş dönem";

/**
 * Ürün sayfasının tam adresi. Yol ya da site adresi yoksa null (ürün adı
 * bağlantısız gösterilir). Yol site adresinin köküne göre çözülür.
 */
export function urunBaglantisi(
  yol: string | null,
  siteAdresi: string | null | undefined,
): string | null {
  if (!yol || !siteAdresi) return null;
  try {
    return new URL(yol, siteAdresi).toString();
  } catch {
    return null;
  }
}

/**
 * Yayın sayılarına giren ürünler: geçmiş dönem ürünleri çıkarılır
 * (PO kararı, Sıla Ergezen, 10 Aralık 01:13). Liste ekranı bütün ürünleri
 * gösterir; sayı, oran ve özetler bu fonksiyonun sonucundan hesaplanır.
 */
export function sayimaGirenUrunler<T extends { gecmisDonem: boolean }>(
  urunler: readonly T[],
): T[] {
  return urunler.filter((u) => !u.gecmisDonem);
}

/**
 * Doğrulanmış satırları panel modeline dönüştürür ve ortak listelerle eşleştirir (T-4.4).
 *
 * - Sprint:
 *   · sprint_id ortak.sprints'te varsa ürün o sprintle döner (sprintEslesme: "eslesti").
 *   · sprint_id ortak.sprints'te yoksa ürün atılmaz, sprintId null döner
 *     (sprintEslesme: "eslesmedi") ve unmatched_records'a yazılır (alan: "sprint").
 *   · sprint_id boşsa ve kaynak "sprint_case" ise sprint zorunlu olduğu için
 *     ürün atılmaz, sprintId null döner (sprintEslesme: "eslesmedi") ve ürün
 *     kimliğiyle unmatched_records'a yazılır (alan: "sprint").
 *   · sprint_id boşsa ve kaynak "sprint_case" değilse eşleşmeyen sayılmaz
 *     (sprintEslesme: "yok").
 * - Ekip üyeleri (member_user_ids):
 *   · Her üye ortak.users'ta aranır; bulunursa katilimciId dolu döner.
 *   · Bulunmazsa üye atılmaz (uyeler listesinde katilimciId: null, eslesti: false
 *     olarak korunur) ve kişi başına bir kez unmatched_records'a yazılır
 *     (alan: "participant").
 * - Ürün yolu ortamın Marketplace adresiyle tam bağlantıya çevrilir
 *   (urunBaglantisi); geçmiş dönem bilgisi görünümden olduğu gibi gelir (T-4.6).
 * - Sonuç ilk yayın tarihi yeniden eskiye (boşlar sonda), ardından ad ve kimlik
 *   sırasıyla döner.
 */
export function urunleriDonustur(
  satirlar: readonly MarketplaceUrunSatiri[],
  listeler: EslestirmeListeleri,
): {
  urunler: MarketplaceUrunu[];
  eslesmeyenler: EslesmeyenMarketplaceKaydi[];
} {
  const eslesmeyenKisiler = new Set<string>();
  const eslesmeyenSprintler = new Set<string>();

  const urunler = satirlar.map((s): MarketplaceUrunu => {
    const uyeler: MarketplaceUrunUyesi[] = [];
    const eslesenUyeler: string[] = [];
    for (const uyeId of s.member_user_ids) {
      if (listeler.ortakKatilimcilar.has(uyeId)) {
        uyeler.push({
          kaynakKimlik: uyeId,
          katilimciId: uyeId,
          eslesti: true,
        });
        eslesenUyeler.push(uyeId);
      } else {
        eslesmeyenKisiler.add(uyeId);
        uyeler.push({
          kaynakKimlik: uyeId,
          katilimciId: null,
          eslesti: false,
        });
      }
    }

    let sprintId: number | null = s.sprint_id;
    let sprintEslesme: SprintEslesmeDurumu;
    if (sprintId !== null) {
      if (listeler.ortakSprintler.has(sprintId)) {
        sprintEslesme = "eslesti";
      } else {
        eslesmeyenSprintler.add(String(sprintId));
        sprintId = null;
        sprintEslesme = "eslesmedi";
      }
    } else if (s.source === SPRINT_ZORUNLU_KAYNAK) {
      eslesmeyenSprintler.add(s.product_id);
      sprintEslesme = "eslesmedi";
    } else {
      sprintEslesme = "yok";
    }

    return {
      id: s.product_id,
      ad: s.name,
      olgunluk: s.maturity ?? null,
      kaynak: s.source ?? null,
      sprintId,
      sprintEslesme,
      uyeler,
      uyeKimlikleri: eslesenUyeler,
      ilkYayinTarihi: s.published_at ?? null,
      durum: s.status,
      guncellemeTarihi: s.updated_at,
      urunYolu: s.product_path ?? null,
      baglanti: urunBaglantisi(s.product_path ?? null, listeler.siteAdresi),
      gecmisDonem: s.is_past_period,
      kategori: s.category ? (s.category_label ?? s.category) : null,
      platformlar: s.platform_labels,
      teknolojiler: s.technology_labels.slice(0, EN_COK_ETIKET),
      gorselAnahtarlari: [
        ...(s.cover_image_key ? [s.cover_image_key] : []),
        ...s.gallery_image_keys,
      ],
    };
  });

  urunler.sort((a, b) => {
    const x = a.ilkYayinTarihi;
    const y = b.ilkYayinTarihi;
    if (x && y && x !== y) return y.localeCompare(x);
    if (x && !y) return -1;
    if (!x && y) return 1;
    return a.ad.localeCompare(b.ad, "tr-TR") || a.id.localeCompare(b.id);
  });

  const eslesmeyenler: EslesmeyenMarketplaceKaydi[] = [
    ...[...eslesmeyenKisiler].map((id): EslesmeyenMarketplaceKaydi => ({
      kaynak: MARKETPLACE_KAYNAGI,
      kaynakKayitKimligi: id,
      alan: "participant",
      neden: ESLESMEYEN_NEDENI,
    })),
    ...[...eslesmeyenSprintler].map((id): EslesmeyenMarketplaceKaydi => ({
      kaynak: MARKETPLACE_KAYNAGI,
      kaynakKayitKimligi: id,
      alan: "sprint",
      neden: ESLESMEYEN_NEDENI,
    })),
  ];

  return { urunler, eslesmeyenler };
}

/**
 * Kişi düzeyi veriyi (uyeler ve uyeKimlikleri) rol yetkisine göre sunucuda süzer.
 * Yetkisiz role kişi düzeyi kimlik listesi gönderilmez (AGENTS.md).
 */
export function kisiVerisiniSuz(
  urunler: readonly MarketplaceUrunu[],
  kisiGorebilir: boolean,
): MarketplaceUrunu[] {
  if (kisiGorebilir) return [...urunler];
  return urunler.map((u) => ({ ...u, uyeler: [], uyeKimlikleri: [] }));
}

/** import_log'a yazılacak okuma özeti (mode: screen). */
export interface MarketplaceAktarimLogu {
  baslangic: Date;
  bitis: Date;
  sonuc: "success" | "partial" | "failed";
  islenen: number;
  reddedilen: number;
  /** Satır hataları; başarısız okumada nedeni (T-13.1). */
  hatalar: readonly (MarketplaceOkumaHatasi | OkumaHatasiKaydi)[];
}

/** Okumanın veritabanı işleri; server-only depoda gerçeklenir. */
export interface MarketplaceOkumaBagimliliklari {
  /** Kullanıcının oturumuyla has_permission('izleme', MARKETPLACE_IZIN_KAYNAGI, 'read'). */
  izinVar(): Promise<boolean>;
  /** Kişi düzeyindeki uyeKimlikleri alanını görebilir mi (rol matrisi). */
  kisiGorebilir(): Promise<boolean>;
  /** Görünümün ham satırları; görünüm henüz yoksa null. */
  oku(): Promise<readonly unknown[] | null>;
  /** Verilen kimliklerden ortak.users'ta olanlar. */
  ortakKatilimcilar(kimlikler: readonly string[]): Promise<ReadonlySet<string>>;
  /** Verilen kimliklerden ortak.sprints'te olanlar. */
  ortakSprintler(kimlikler: readonly number[]): Promise<ReadonlySet<number>>;
  eslesmeyenleriYaz(
    kayitlar: readonly EslesmeyenMarketplaceKaydi[],
  ): Promise<void>;
  logYaz(log: MarketplaceAktarimLogu): Promise<void>;
  /** Ortamın Marketplace adresi (MARKETPLACE_SITE_URL); yoksa null. */
  siteAdresi?: () => string | null;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export type MarketplaceOkumaSonucu =
  | { durum: "yetkisiz" }
  /** Görünüm dev'de henüz yoksa ekran "veri yok" der, kırılmaz. */
  | { durum: "gorunum_yok" }
  /** Okuma başarısız; ekran hata mesajı gösterir, son okunan veri kalır. */
  | { durum: "hata"; mesaj: string }
  | {
      durum: "tamam";
      urunler: MarketplaceUrunu[];
      hatalar: MarketplaceOkumaHatasi[];
      eslesmeyenSayisi: number;
    };

export const OKUMA_HATASI_MESAJI =
  "Marketplace'ten ürünler okunamadı. Son okunan veri gösteriliyor.";

/**
 * Ekran açılışı ve "Yenile" için tek okuma:
 *   1. İzin (getClaims oturumuyla has_permission); yoksa hiçbir şey okunmaz.
 *   2. Görünüm service_role ile okunur; yoksa "gorunum_yok".
 *   3. Satırlar doğrulanır, geçersizler hata raporuna girer.
 *   4. Üyeler ve sprint'ler ortak listelerle eşleşir; eşleşmeyenler
 *      unmatched_records'a yazılır.
 *   5. Kişi düzeyi veri rol matrisine göre sunucuda süzülür.
 *   6. Okuma import_log'a yazılır (source marketplace, mode screen).
 *      Başarısız okuma da "failed" ve nedeniyle yazılır; log yazılamaması
 *      okumayı durdurmaz (T-13.1).
 */
export async function marketplaceUrunleriniOku(
  b: MarketplaceOkumaBagimliliklari,
): Promise<MarketplaceOkumaSonucu> {
  const simdi = b.simdi ?? (() => new Date());
  let izin: boolean;
  let kisiIzni: boolean;
  try {
    izin = await b.izinVar();
    if (!izin) return { durum: "yetkisiz" };
    kisiIzni = await b.kisiGorebilir();
  } catch {
    return { durum: "hata", mesaj: OKUMA_HATASI_MESAJI };
  }

  const baslangic = simdi();
  try {
    const ham = await b.oku();
    if (ham === null) return { durum: "gorunum_yok" };

    const { satirlar, hatalar } = satirlariDogrula(ham);
    const uyeKimlikleri = [
      ...new Set(satirlar.flatMap((s) => s.member_user_ids)),
    ];
    const sprintKimlikleri = [
      ...new Set(
        satirlar
          .map((s) => s.sprint_id)
          .filter((id): id is number => id !== null),
      ),
    ];

    const [ortakKatilimcilar, ortakSprintler] = await Promise.all([
      uyeKimlikleri.length > 0
        ? b.ortakKatilimcilar(uyeKimlikleri)
        : Promise.resolve(new Set<string>()),
      sprintKimlikleri.length > 0
        ? b.ortakSprintler(sprintKimlikleri)
        : Promise.resolve(new Set<number>()),
    ]);

    const { urunler: hamUrunler, eslesmeyenler } = urunleriDonustur(satirlar, {
      ortakKatilimcilar,
      ortakSprintler,
      siteAdresi: b.siteAdresi?.() ?? null,
    });
    if (eslesmeyenler.length > 0) await b.eslesmeyenleriYaz(eslesmeyenler);

    const reddedilen = new Set(hatalar.map((h) => h.sira)).size;
    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc =
      reddedilen === 0 ? "success" : satirlar.length > 0 ? "partial" : "failed";
    okumaSonucunuKaydet(MARKETPLACE_KAYNAGI, sonuc, bitis, reddedilen);
    await loguDene(MARKETPLACE_KAYNAGI, () =>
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
      urunler: kisiVerisiniSuz(hamUrunler, kisiIzni),
      hatalar,
      eslesmeyenSayisi: eslesmeyenler.length,
    };
  } catch (hata) {
    // Bitiş okuma bitince alınır; yazım yanıttan sonra olsa da süre doğru kalır.
    const bitis = simdi();
    const sonuc = "failed";
    okumaSonucunuKaydet(MARKETPLACE_KAYNAGI, sonuc, bitis);
    await loguDene(MARKETPLACE_KAYNAGI, () =>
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
