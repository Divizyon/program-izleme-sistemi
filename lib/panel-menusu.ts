import {
  EKRANLAR,
  ekraniGorebilir,
  programIzlemeyeGirebilir,
  type Ekran,
  type Rol,
} from "./yetki";

// Panel menüsü · T-0.7
//
// Menüdeki ekranlar lib/yetki.ts'teki EKRANLAR'dan gelir; burada yalnızca
// gruplar, sıra ve kısa menü adları durur. Bir ekran menüde görünmesi için
// hem buradaki listede olmalı hem de rolün o ekranı görme yetkisi olmalı
// (ekraniGorebilir). Rolü olmayan hesaba menü boş döner.
//
// Listede yalnızca sayfası olan ve parametresiz açılan ekranlar var:
//   - [id] gibi parametreli ekranlar (katılımcı detayı) listeden açılır.
//   - Gecikmiş kartlar (/program/gecikmis) bir ekip için açılır; ekip
//     listesindeki satırlardan ulaşılır. Bekleyen işler (deneme/ui-ux) menüde
//     Ekipler'in alt başlığı; ekipsiz açılınca ekip seçilir.
//   - Sayfası henüz olmayan ekranlar (kritik devamsızlık, haftalık değişim)
//     sayfaları gelince eklenir. panel-menusu.test.ts sayfası olup menüde
//     olmayan ekranı yakalar.
// Menü yalnızca yol gösterir; yetki her sayfada sunucuda yeniden kontrol edilir.

export interface MenuOgesi {
  ekran: Ekran;
  /** Menüdeki kısa ad. */
  ad: string;
  adres: string;
  /** Üstündeki öğenin alt sekmesi; menüde içeriden, küçük yazılır. */
  alt?: boolean;
  /** Öğenin yanındaki kısa bilgi (ör. açık uyarı sayısı); yoksa çizilmez. */
  rozet?: string;
}

export interface MenuGrubu {
  baslik: string;
  ogeler: MenuOgesi[];
}

/**
 * Menüde ayrı öğesi olmayan, bir ekranın alt sekmesi olan ekranlar → üst
 * ekran. Menüde üst ekran seçili görünür (adres onun altında).
 */
export const ALT_SEKMELER: Readonly<Partial<Record<Ekran, Ekran>>> = {
  // T-44.1: "Plan ve gerçekleşme"nin alt sekmesi (/program/ozet/plan-degisimi).
  ilk_guncel_plan: "plan_ozeti",
};

/**
 * Menüde kendi satırı olan ama bir üst öğenin altında, içeriden gösterilen
 * ekranlar (deneme/ui-ux). Tanımda üst öğenin hemen arkasından gelir.
 */
export const MENU_ALT_OGELERI: ReadonlySet<Ekran> = new Set<Ekran>([
  "gunluk_talepler",
  "tamamlanan_isler",
  "bekleyen_isler",
]);

/** Grup → [ekran, kısa ad]; sıra menüdeki sırayla aynı. */
export const MENU_TANIMI: ReadonlyArray<{
  baslik: string;
  ogeler: ReadonlyArray<readonly [Ekran, string]>;
}> = [
  {
    baslik: "Özet",
    ogeler: [["ozet", "Direktörlük özeti"]],
  },
  {
    baslik: "Uyarılar",
    ogeler: [["uyarilar", "Uyarılar"]],
  },
  {
    baslik: "Raporlar",
    ogeler: [["raporlar", "Raporlar"]],
  },
  {
    baslik: "Katılım",
    ogeler: [
      ["ekip_ozeti", "Ekip özeti"],
      ["katilimci_listesi", "Katılımcılar"],
      ["direktorluk_ozeti", "Program geneli"],
      ["haftalik_grafik", "Haftalık devam"],
      ["gunluk_aktiflik", "Günlük aktifliği"],
      ["gunluk_talepler", "Talepler"],
      ["ekip_haftalik_karsilastirma", "Ekip karşılaştırması"],
      ["kritik_esik", "Kritik eşik"],
    ],
  },
  {
    baslik: "Etkinlik",
    ogeler: [["etkinlikler", "Etkinlikler"]],
  },
  {
    baslik: "Üretim",
    ogeler: [["uretim_urunleri", "Ürünler"]],
  },
  {
    baslik: "Program",
    ogeler: [
      ["program_ilerlemesi", "Program İlerlemesi"],
      ["ekip_listesi", "Ekipler"],
      ["tamamlanan_isler", "Tamamlanan işler"],
      ["bekleyen_isler", "Bekleyen işler"],
      ["plan_ozeti", "Plan ve gerçekleşme"],
      ["baslangic_plani", "Başlangıç planı"],
      ["kapanis_sonucu", "Sprint sonucu"],
      ["urun_hedefi", "Ürün hedefi"],
    ],
  },
  {
    baslik: "360°",
    ogeler: [
      ["degerlendirme_360", "Değerlendirme sonuçları"],
      ["ilerleme_esikleri", "İlerleme yok eşikleri"],
    ],
  },
  {
    baslik: "Veri",
    ogeler: [
      ["kaynak_durumu", "Kaynak durumu"],
      ["eslesmeyen_kayitlar", "Eşleşmeyen kayıtlar"],
      ["erisim_kayitlari", "Erişim kayıtları"],
    ],
  },
];

/** Rolün görebildiği menü; rolü yoksa boş. Boş kalan grup dönmez. */
export function panelMenusu(rol: Rol | null): MenuGrubu[] {
  if (!programIzlemeyeGirebilir(rol)) return [];
  return MENU_TANIMI.map(({ baslik, ogeler }) => ({
    baslik,
    ogeler: ogeler
      .filter(([ekran]) => ekraniGorebilir(rol, ekran))
      .map(([ekran, ad]) => ({
        ekran,
        ad,
        adres: EKRANLAR[ekran].adres,
        ...(MENU_ALT_OGELERI.has(ekran) ? { alt: true } : {}),
      })),
  })).filter((g) => g.ogeler.length > 0);
}

/**
 * Menü öğesi bu adreste aktif mi? Öğenin kendi adresi ya da altındaki bir
 * sayfa (ör. /program/bekleyen → Ekipler). Daha uzun eşleşen başka bir öğe
 * varsa o seçilir (ör. /katilim/katilimcilar → Katılımcılar, Ekip özeti değil).
 */
export function aktifOge(
  gruplar: readonly MenuGrubu[],
  yol: string,
): Ekran | null {
  let secilen: MenuOgesi | null = null;
  for (const oge of gruplar.flatMap((g) => g.ogeler)) {
    const eslesir = yol === oge.adres || yol.startsWith(`${oge.adres}/`);
    if (eslesir && (!secilen || oge.adres.length > secilen.adres.length)) {
      secilen = oge;
    }
  }
  return secilen?.ekran ?? null;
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
