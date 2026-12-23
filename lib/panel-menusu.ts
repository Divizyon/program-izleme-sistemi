import {
  DEGERLENDIRME_SAYFALARI,
  degerlendirmeAdresi,
} from "./degerlendirme-sayfalari";
import type { GelisimProgrami } from "./gelisim-programi";
import {
  EKRANLAR,
  ekranBul,
  ekraniGorebilir,
  programIzlemeyeGirebilir,
  type Ekran,
  type Rol,
} from "./yetki";

// Panel menüsü · T-0.7, 195
//
// Menüdeki ekranlar lib/yetki.ts'teki EKRANLAR'dan gelir; burada yalnızca
// gruplar, sıra ve kısa menü adları durur. Bir ekran menüde görünmesi için
// hem buradaki listede olmalı hem de rolün o ekranı görme yetkisi olmalı
// (ekraniGorebilir). Rolü olmayan hesaba menü boş döner.
//
// 195 (Sıla, 18 Ara): menü yedi başlığa indi; 22 Ara'da Yeni Medya Programı ve
// Animasyon Programı eklendi (dokuz). 23 Ara (Sıla Ergezen): Katılımcılar tek
// bağlantı oldu; değerlendirme sonuçlarının dört sayfası üç programın altına
// geldi. Alt başlığı olan üç grup (Yazılım, Yeni Medya ve Animasyon Programı)
// okla açılır; Direktörlük Özeti 20 Ara'dan beri tek bağlantı (/); ötekiler doğrudan
// bağlantıdır (Ürünler'in alt başlıkları 19 Ara'da kalktı). Sayfa başlıkları
// menüdeki adla aynıdır (tüm ekranlar düzeltmesi, 19 Ara).
// Sayfası olup menüde görünmeyen ekranlar MENU_DISI'nda: her biri ya bir
// menü öğesinin içinden (sekme / bağlantı) açılır ya da üst bardaki zilden
// (uyarılar) veya Ayarlar'dan (veri ekranları). panel-menusu.test.ts
// sayfası olup ikisinde de olmayan ekranı yakalar.
// Menü yalnızca yol gösterir; yetki her sayfada sunucuda yeniden kontrol edilir.

export interface MenuOgesi {
  /** Ekranı henüz olmayan ("yakında") öğede yok. */
  ekran?: Ekran;
  /** Menüdeki kısa ad. */
  ad: string;
  /** "Yakında" öğede yok; öğe tıklanmaz. */
  adres?: string;
  /** Ekranı henüz yok; soluk ve tıklanmaz çizilir. */
  yakinda?: true;
  /** Öğenin yanındaki kısa bilgi (ör. sayı); yoksa çizilmez. */
  rozet?: string;
}

export interface MenuGrubu {
  baslik: string;
  /**
   * Alt başlıkları okla açılır mı? Açılmayan grubun tek öğesi vardır ve
   * başlığın kendisi o öğenin bağlantısıdır.
   */
  acilir: boolean;
  ogeler: MenuOgesi[];
}

/** Menüde olmayan bir ekranın yeri. */
export type MenuDisiYer =
  /**
   * Bu menü öğesinin içinden açılır; orada iken o öğe seçili görünür.
   * `sekme`: üst menü öğesinin sayfa sekmelerindeki adı (SayfaSekmeleri).
   * Sekmesi olmayan ekran üst sayfanın içinden bağlantıyla açılır (ör.
   * bekleyen işler Ekipler'deki geçişten, katılımcı detayı listeden).
   */
  | { ust: Ekran; sekme?: string }
  /** Üst bardaki zil (uyarılar modalı). */
  | { yer: "zil" }
  /** Ayarlar modalındaki Veri bölümü. */
  | { yer: "ayarlar" };

/**
 * Sayfası olup menüde görünmeyen ekranlar (195). `ust` olanlarda menüde üst
 * öğe seçili görünür; üst öğe de menüde olmayabilir, zincir izlenir.
 */
export const MENU_DISI: Readonly<Partial<Record<Ekran, MenuDisiYer>>> = {
  // Yazılım Programı › Ekip Özeti. Sekme şeridi 22 Aralık'ta kalktı; bu
  // ekranlar adresle ya da bağlantıyla açılır.
  direktorluk_ozeti: { ust: "ekip_ozeti" },
  gunluk_aktiflik: { ust: "ekip_ozeti" },
  gunluk_talepler: { ust: "ekip_ozeti" },
  kritik_esik: { ust: "ekip_ozeti" },
  haftalik_grafik: { ust: "ekip_ozeti" },
  ekip_haftalik_karsilastirma: { ust: "haftalik_grafik" },
  ekip_haftalik_degisim: { ust: "ekip_ozeti" },
  katilimci_haftalik_degisim: { ust: "ekip_haftalik_degisim" },
  // Katılımcılar › Katılımcı listesi. "Katılım" ekranı kalktı (Sıla Aktaş,
  // 22 Ara); adresi listeye yönlenir.
  katilimci_listesi: { ust: "katilimci_tum_listesi" },
  katilimci_detayi: { ust: "katilimci_tum_listesi" },
  // Yazılım Programı › Değerlendirme Sonuçları
  ilerleme_esikleri: {
    ust: "degerlendirme_360",
    sekme: "İlerleme Yok Eşikleri",
  },
  // Yazılım Programı › Program Planı (sekmeleri 22 Aralık'ta kalktı)
  urun_hedefi: { ust: "baslangic_plani" },
  plan_ozeti: { ust: "baslangic_plani" },
  ilk_guncel_plan: { ust: "plan_ozeti" },
  // Yazılım Programı › Program İlerlemesi
  ekip_listesi: { ust: "program_ilerlemesi" },
  ekip_360_detayi: { ust: "program_ilerlemesi" },
  bekleyen_isler: { ust: "ekip_listesi" },
  tamamlanan_isler: { ust: "ekip_listesi" },
  // Ürünler › Marketplace ürünleri
  urun_detayi: { ust: "uretim_urunleri" },
  // Programların boş sayfaları menüden kalktı (23 Ara); adresle açılır.
  yeni_medya_programi: { ust: "degerlendirme_360" },
  animasyon_programi: { ust: "degerlendirme_360" },
  // Zil ve Ayarlar
  uyarilar: { yer: "zil" },
  kaynak_durumu: { yer: "ayarlar" },
  eslesmeyen_kayitlar: { yer: "ayarlar" },
  erisim_kayitlari: { yer: "ayarlar" },
  uyari_ayarlari: { yer: "ayarlar" },
};

/** Bir menü öğesinin sayfa sekmesi (195). */
export interface Sekme {
  ekran: Ekran;
  ad: string;
  adres: string;
}

/** Menü dışı ekranın menüdeki üst öğesi (zincir izlenir); yoksa null. */
function menudekiUst(ekran: Ekran, menude: ReadonlySet<Ekran>): Ekran | null {
  let e: Ekran | null = ekran;
  for (let adim = 0; e && adim < 8; adim++) {
    if (menude.has(e)) return e;
    const yer: MenuDisiYer | undefined = MENU_DISI[e];
    e = yer && "ust" in yer ? yer.ust : null;
  }
  return null;
}

/**
 * Rolün menüsündeki her öğenin sayfa sekmeleri (195): öğenin kendisi ve
 * menü dışında kalıp ona bağlanan, sekme adı olan ekranlar (MENU_DISI
 * sırasıyla). Rolün göremediği ekran sekmeye girmez; tek sekmesi kalan öğe
 * listede yer almaz.
 */
export function sayfaSekmeleri(
  rol: Rol | null,
  gruplar: readonly MenuGrubu[],
): Partial<Record<Ekran, Sekme[]>> {
  const ogeler = gruplar.flatMap((g) => g.ogeler);
  const menude = new Set(ogeler.flatMap((o) => (o.ekran ? [o.ekran] : [])));
  const sonuc: Partial<Record<Ekran, Sekme[]>> = {};
  for (const oge of ogeler) {
    // Aynı ekranı açan öğelerden (değerlendirme sayfaları) ilki sekmeleri tutar.
    if (!oge.ekran || !oge.adres || sonuc[oge.ekran]) continue;
    const liste: Sekme[] = [{ ekran: oge.ekran, ad: oge.ad, adres: oge.adres }];
    for (const [ekran, yer] of Object.entries(MENU_DISI) as [
      Ekran,
      MenuDisiYer,
    ][]) {
      if (!("ust" in yer) || !yer.sekme) continue;
      if (!ekraniGorebilir(rol, ekran)) continue;
      if (menudekiUst(ekran, menude) !== oge.ekran) continue;
      liste.push({ ekran, ad: yer.sekme, adres: EKRANLAR[ekran].adres });
    }
    if (liste.length > 1) sonuc[oge.ekran] = liste;
  }
  return sonuc;
}

/** Bu adreste seçili sekme: adresi en uzun önek olan sekme; yoksa null. */
export function seciliSekme(
  sekmeler: readonly Sekme[],
  yol: string,
): Ekran | null {
  let secilen: Sekme | null = null;
  for (const s of sekmeler) {
    const eslesir = yol === s.adres || yol.startsWith(`${s.adres}/`);
    if (eslesir && (!secilen || s.adres.length > secilen.adres.length)) {
      secilen = s;
    }
  }
  return secilen?.ekran ?? null;
}

/**
 * Menü tanımında öğe: ekran + ad (+ ekranın adresinden farklıysa adres) ya da
 * ekranı henüz olmayan "yakında".
 */
type OgeTanimi =
  | readonly [Ekran, string]
  | readonly [Ekran, string, string]
  | { readonly yakinda: string };

/** Programın değerlendirme sayfaları (Sıla Ergezen, 23 Ara). */
const degerlendirmeOgeleri = (program: GelisimProgrami): OgeTanimi[] =>
  DEGERLENDIRME_SAYFALARI.map(
    (s) =>
      ["degerlendirme_360", s.ad, degerlendirmeAdresi(program, s.kod)] as const,
  );

/** Grup → öğeler; sıra menüdeki sırayla aynı (195). */
export const MENU_TANIMI: ReadonlyArray<{
  baslik: string;
  acilir: boolean;
  ogeler: ReadonlyArray<OgeTanimi>;
}> = [
  {
    // Selçuk, 20 Ara: tek bağlantı, açılış panosu (/). Ekip özeti Sprint'e
    // taşındı.
    baslik: "Direktörlük Özeti",
    acilir: false,
    ogeler: [["ozet", "Direktörlük Özeti"]],
  },
  {
    // Sıla Ergezen, 23 Ara: "Katılımcı listesi" tek "Katılımcılar" bağlantısı;
    // Değerlendirme Sonuçları programların altına taşındı.
    baslik: "Katılımcılar",
    acilir: false,
    ogeler: [["katilimci_tum_listesi", "Katılımcılar"]],
  },
  {
    baslik: "Etkinlikler",
    acilir: false,
    ogeler: [["etkinlikler", "Etkinlikler"]],
  },
  {
    // Eski adı "Sprint" (CU-z8r3feekvf).
    baslik: "Yazılım Programı",
    acilir: true,
    ogeler: [
      ["baslangic_plani", "Program Planı"],
      ["program_ilerlemesi", "Program İlerlemesi"],
      ["kapanis_sonucu", "Program Sonucu"],
      // Raporlar'daki sprint raporu (Sıla Aktaş, 23 Ara).
      ["program_raporu", "Program Raporu"],
      ["ekip_ozeti", "Ekip Özeti"],
      ...degerlendirmeOgeleri("yazilim"),
    ],
  },
  // Yalnız değerlendirme sayfaları (örnek veri, 23 Ara). Programın boş
  // sayfası (CU-z8r3feekud) menüden kalktı; adresiyle açılır.
  {
    baslik: "Yeni Medya Programı",
    acilir: true,
    ogeler: degerlendirmeOgeleri("yeni_medya"),
  },
  {
    baslik: "Animasyon Programı",
    acilir: true,
    ogeler: degerlendirmeOgeleri("animasyon"),
  },
  {
    // Sıla, 19 Ara: Marketplace ve Sprint ürünleri bize ayrı gelmiyor; alt
    // başlıklar kalktı, tek "Ürünler" bağlantısı (sayfa başlığı da "Ürünler").
    baslik: "Ürünler",
    acilir: false,
    ogeler: [["uretim_urunleri", "Ürünler"]],
  },
  {
    baslik: "Raporlar",
    acilir: false,
    ogeler: [["raporlar", "Raporlar"]],
  },
  {
    baslik: "Talep ve Destek",
    acilir: false,
    ogeler: [["talep_destek", "Talep ve Destek"]],
  },
];

/** Tanımdaki gerçek (ekranı olan) öğelerin ekranları. */
export const menudekiEkranlar = (): Ekran[] =>
  MENU_TANIMI.flatMap((g) =>
    g.ogeler.flatMap((o) => ("yakinda" in o ? [] : [o[0]])),
  );

/**
 * Rolün görebildiği menü; rolü yoksa boş. Rolün görebildiği ekranı kalmayan
 * grup dönmez; yalnız "yakında" öğelerden oluşan grup (şu an yok)
 * programa girebilen herkese görünür.
 */
export function panelMenusu(rol: Rol | null): MenuGrubu[] {
  if (!programIzlemeyeGirebilir(rol)) return [];
  return MENU_TANIMI.flatMap(({ baslik, acilir, ogeler }) => {
    const gorunen = ogeler.filter(
      (o) => "yakinda" in o || ekraniGorebilir(rol, o[0]),
    );
    const gercekVar = gorunen.some((o) => !("yakinda" in o));
    const hepsiYakinda = ogeler.every((o) => "yakinda" in o);
    if (!gercekVar && !hepsiYakinda) return [];
    return [
      {
        baslik,
        acilir,
        ogeler: gorunen.map((o): MenuOgesi =>
          "yakinda" in o
            ? { ad: o.yakinda, yakinda: true }
            : { ekran: o[0], ad: o[1], adres: o[2] ?? EKRANLAR[o[0]].adres },
        ),
      },
    ];
  });
}

/** Adresin ekranı: tam eşleşme, yoksa adresi en uzun önek olan ekran. */
function adresinEkrani(yol: string): Ekran | null {
  const tam = ekranBul(yol);
  if (tam) return tam;
  let secilen: Ekran | null = null;
  for (const [ekran, { adres }] of Object.entries(EKRANLAR) as [
    Ekran,
    { adres: string },
  ][]) {
    if (adres.includes("[")) continue;
    if (
      yol.startsWith(`${adres}/`) &&
      (!secilen || adres.length > EKRANLAR[secilen].adres.length)
    ) {
      secilen = ekran;
    }
  }
  return secilen;
}

/**
 * Bu adreste menüde seçili görünecek öğe. Adresin ekranı menüdeyse o;
 * menü dışıysa MENU_DISI'ndaki üst öğe zinciri izlenir (ör. /program →
 * Ekipler → Program İlerlemesi). Zil ve Ayarlar'dan açılan ekranlarda ya da
 * Program İzleme dışı adreste seçili öğe yok.
 */
export function aktifOge(
  gruplar: readonly MenuGrubu[],
  yol: string,
): Ekran | null {
  const menude = new Set(
    gruplar.flatMap((g) => g.ogeler.flatMap((o) => (o.ekran ? [o.ekran] : []))),
  );
  const ekran = adresinEkrani(yol);
  return ekran ? menudekiUst(ekran, menude) : null;
}

/**
 * Bu adreste menüde seçili görünecek öğenin adresi. Seçili ekran aktifOge'den
 * gelir; aynı ekranı açan birden çok öğe varsa (değerlendirme sayfaları, 23
 * Ara) adresi bu yol ya da yolun öneki olan en uzun öğe, o da yoksa ilki.
 */
export function aktifAdres(
  gruplar: readonly MenuGrubu[],
  yol: string,
): string | null {
  const ekran = aktifOge(gruplar, yol);
  if (!ekran) return null;
  const adresler = gruplar
    .flatMap((g) => g.ogeler)
    .flatMap((o) => (o.ekran === ekran && o.adres ? [o.adres] : []));
  let secilen: string | null = null;
  for (const adres of adresler) {
    const eslesir = yol === adres || yol.startsWith(`${adres}/`);
    if (eslesir && (!secilen || adres.length > secilen.length)) secilen = adres;
  }
  return secilen ?? adresler[0] ?? null;
}

/**
 * Uyarılar öğesinin rozeti (E7-T04): son hesaplamadaki açık uyarı sayısı.
 * Açık uyarı yoksa "Açık uyarı yok"; sayı okunamadıysa rozet yok.
 */
export function uyariRozeti(sayi: number | null): string | undefined {
  if (sayi === null) return undefined;
  return sayi === 0 ? "Açık uyarı yok" : String(sayi);
}

/** Verilen ekranın öğesine rozet ekler; öteki öğeler değişmez. */
export function rozetEkle(
  gruplar: readonly MenuGrubu[],
  ekran: Ekran,
  rozet: string | undefined,
): MenuGrubu[] {
  return gruplar.map((g) => ({
    ...g,
    ogeler: g.ogeler.map((o) =>
      o.ekran === ekran && rozet !== undefined ? { ...o, rozet } : o,
    ),
  }));
}
