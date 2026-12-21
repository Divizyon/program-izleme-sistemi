import { describe, expect, it, vi } from "vitest";

import {
  ESLESMEYEN_NEDENI,
  GECMIS_DONEM_ETIKETI,
  sayimaGirenUrunler,
  urunBaglantisi,
  kisiVerisiniSuz,
  marketplaceUrunleriniOku,
  OKUMA_HATASI_MESAJI,
  satirlariDogrula,
  SPRINT_ZORUNLU_KAYNAK,
  urunDurumAdi,
  urunleriDonustur,
  type MarketplaceOkumaBagimliliklari,
} from "./marketplace-urunleri";

const URUN_1 = "11111111-1111-4111-8111-111111111111";
const URUN_2 = "22222222-2222-4222-8222-222222222222";
const ALI = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const AYSE = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const YABANCI = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

function satir(ek: Record<string, unknown> = {}) {
  return {
    product_id: URUN_1,
    name: "Divizyon Asistan",
    maturity: "mvp",
    source: "bootcamp",
    sprint_id: 3,
    member_user_ids: [ALI, AYSE],
    published_at: "2026-12-08T10:00:00+00:00",
    status: "published",
    updated_at: "2026-12-08T12:00:00+00:00",
    product_path: "/showcase/divizyon-asistan",
    is_past_period: false,
    ...ek,
  };
}

describe("satirlariDogrula", () => {
  it("yayımlanmış ve arşivlenmiş geçerli satırları kabul eder; boş alanlara izin verir", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir(),
      satir({
        product_id: URUN_2,
        name: "Arşiv Ürün",
        maturity: null,
        source: "",
        sprint_id: null,
        member_user_ids: [],
        published_at: null,
        status: "archived",
      }),
    ]);
    expect(hatalar).toEqual([]);
    expect(satirlar).toHaveLength(2);
    expect(satirlar[0]).toMatchObject({
      product_id: URUN_1,
      sprint_id: 3,
      member_user_ids: [ALI, AYSE],
      status: "published",
    });
    expect(satirlar[1]).toMatchObject({
      product_id: URUN_2,
      maturity: undefined,
      source: undefined,
      sprint_id: null,
      member_user_ids: [],
      published_at: undefined,
      status: "archived",
    });
  });

  it("sprint_id bigint olarak metin gelse de sayıya çevirir", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ sprint_id: "14" }),
    ]);
    expect(hatalar).toEqual([]);
    expect(satirlar[0].sprint_id).toBe(14);
  });

  it("geçersiz durum E04 ile rapora girer, diğer satırlar okunmaya devam eder", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ status: "draft" }),
      satir({ product_id: URUN_2, status: "archived" }),
    ]);
    expect(satirlar).toHaveLength(1);
    expect(satirlar[0].product_id).toBe(URUN_2);
    expect(hatalar).toEqual([
      { sira: 1, alan: "status", kod: "E04", mesaj: "İzin verilmeyen değer" },
    ]);
  });

  it("büyük/küçük harf farkı da geçersiz durum sayılır", () => {
    const { hatalar } = satirlariDogrula([satir({ status: "Published" })]);
    expect(hatalar.map((h) => h.kod)).toEqual(["E04"]);
  });

  it("zorunlu alan eksikse E01, biçim hatalıysa E02 döner", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ product_id: null, name: "   ", updated_at: undefined }),
      satir({
        product_id: "degil-uuid",
        sprint_id: -5,
        member_user_ids: ["bozuk"],
      }),
      satir({ member_user_ids: null }),
    ]);
    expect(satirlar).toEqual([]);
    expect(hatalar.map((h) => [h.sira, h.alan, h.kod])).toEqual([
      [1, "product_id", "E01"],
      [1, "name", "E01"],
      [1, "updated_at", "E01"],
      [2, "product_id", "E02"],
      [2, "sprint_id", "E02"],
      [2, "member_user_ids.0", "E02"],
      [3, "member_user_ids", "E01"],
    ]);
  });

  it("nesne olmayan satır E02 alır", () => {
    const { hatalar } = satirlariDogrula(["bozuk"]);
    expect(hatalar).toEqual([
      { sira: 1, alan: "", kod: "E02", mesaj: "Alanın biçimi hatalı" },
    ]);
  });
});

describe("urunDurumAdi", () => {
  it("durum kodlarını Türkçe adlara çevirir", () => {
    expect(urunDurumAdi("published")).toBe("Yayımlandı");
    expect(urunDurumAdi("archived")).toBe("Arşivlendi");
  });
});

describe("urunleriDonustur", () => {
  it("eşleşmeyen üye ve sprinti atmadan korur, tekilleştirip eşleşmeyen listesine yazar ve ürünleri sıralar", () => {
    const { satirlar } = satirlariDogrula([
      satir({
        product_id: URUN_1,
        name: "Eski Ürün",
        sprint_id: 99,
        member_user_ids: [ALI, YABANCI],
        published_at: "2026-12-01T10:00:00+00:00",
      }),
      satir({
        product_id: URUN_2,
        name: "Yeni Ürün",
        sprint_id: 3,
        member_user_ids: [YABANCI, AYSE],
        published_at: "2026-12-08T10:00:00+00:00",
      }),
    ]);

    const { urunler, eslesmeyenler } = urunleriDonustur(satirlar, {
      ortakKatilimcilar: new Set([ALI, AYSE]),
      ortakSprintler: new Set([3]),
    });

    expect(urunler.map((u) => u.id)).toEqual([URUN_2, URUN_1]);
    expect(urunler[0]).toEqual({
      id: URUN_2,
      ad: "Yeni Ürün",
      olgunluk: "mvp",
      kaynak: "bootcamp",
      sprintId: 3,
      sprintEslesme: "eslesti",
      uyeler: [
        { kaynakKimlik: YABANCI, katilimciId: null, eslesti: false },
        { kaynakKimlik: AYSE, katilimciId: AYSE, eslesti: true },
      ],
      uyeKimlikleri: [AYSE],
      ilkYayinTarihi: "2026-12-08T10:00:00+00:00",
      durum: "published",
      guncellemeTarihi: "2026-12-08T12:00:00+00:00",
      urunYolu: "/showcase/divizyon-asistan",
      baglanti: null,
      gecmisDonem: false,
      kategori: null,
      platformlar: [],
      teknolojiler: [],
      gorselAnahtarlari: [],
    });
    expect(urunler[1].sprintId).toBeNull();
    expect(urunler[1].sprintEslesme).toBe("eslesmedi");
    expect(urunler[1].uyeler).toEqual([
      { kaynakKimlik: ALI, katilimciId: ALI, eslesti: true },
      { kaynakKimlik: YABANCI, katilimciId: null, eslesti: false },
    ]);
    expect(urunler[1].uyeKimlikleri).toEqual([ALI]);

    expect(eslesmeyenler).toEqual([
      {
        kaynak: "marketplace",
        kaynakKayitKimligi: YABANCI,
        alan: "participant",
        neden: ESLESMEYEN_NEDENI,
      },
      {
        kaynak: "marketplace",
        kaynakKayitKimligi: "99",
        alan: "sprint",
        neden: ESLESMEYEN_NEDENI,
      },
    ]);
  });

  it("kaynak sprint_case değilse ve sprint_id boşsa eşleşmeyen sayılmaz (sprint zorunlu değil)", () => {
    const { satirlar } = satirlariDogrula([
      satir({
        product_id: URUN_1,
        source: "bootcamp",
        sprint_id: null,
        member_user_ids: [ALI],
      }),
      satir({
        product_id: URUN_2,
        source: null,
        sprint_id: null,
        member_user_ids: [AYSE],
      }),
    ]);

    const { urunler, eslesmeyenler } = urunleriDonustur(satirlar, {
      ortakKatilimcilar: new Set([ALI, AYSE]),
      ortakSprintler: new Set([3]),
    });

    expect(urunler).toHaveLength(2);
    expect(urunler.map((u) => [u.sprintId, u.sprintEslesme])).toEqual([
      [null, "yok"],
      [null, "yok"],
    ]);
    expect(eslesmeyenler).toEqual([]);
  });

  it("kaynak sprint_case ise ve sprint_id boşsa ürün atılmaz, sprint eşleşmeyen olarak yazılır", () => {
    const { satirlar } = satirlariDogrula([
      satir({
        product_id: URUN_1,
        source: SPRINT_ZORUNLU_KAYNAK,
        sprint_id: null,
        member_user_ids: [ALI],
      }),
    ]);

    const { urunler, eslesmeyenler } = urunleriDonustur(satirlar, {
      ortakKatilimcilar: new Set([ALI]),
      ortakSprintler: new Set([3]),
    });

    expect(urunler).toHaveLength(1);
    expect(urunler[0].sprintId).toBeNull();
    expect(urunler[0].sprintEslesme).toBe("eslesmedi");
    expect(eslesmeyenler).toEqual([
      {
        kaynak: "marketplace",
        kaynakKayitKimligi: URUN_1,
        alan: "sprint",
        neden: ESLESMEYEN_NEDENI,
      },
    ]);
  });

  it("yayım tarihi olmayan ürünleri listenin sonuna koyar", () => {
    const { satirlar } = satirlariDogrula([
      satir({ product_id: URUN_1, name: "Tarihsiz", published_at: null }),
      satir({
        product_id: URUN_2,
        name: "Tarihli",
        published_at: "2026-12-05T10:00:00+00:00",
      }),
    ]);
    const { urunler } = urunleriDonustur(satirlar, {
      ortakKatilimcilar: new Set([ALI, AYSE]),
      ortakSprintler: new Set([3]),
    });
    expect(urunler.map((u) => u.id)).toEqual([URUN_2, URUN_1]);
  });
});

describe("kisiVerisiniSuz", () => {
  it("kişi görme yetkisi yoksa uyeler ve uyeKimlikleri boşaltılır", () => {
    const { satirlar } = satirlariDogrula([
      satir({ member_user_ids: [ALI, YABANCI] }),
    ]);
    const { urunler } = urunleriDonustur(satirlar, {
      ortakKatilimcilar: new Set([ALI]),
      ortakSprintler: new Set([3]),
    });

    const suzulmus = kisiVerisiniSuz(urunler, false)[0];
    expect(suzulmus.uyeler).toEqual([]);
    expect(suzulmus.uyeKimlikleri).toEqual([]);

    const yetkili = kisiVerisiniSuz(urunler, true)[0];
    expect(yetkili.uyeler).toEqual([
      { kaynakKimlik: ALI, katilimciId: ALI, eslesti: true },
      { kaynakKimlik: YABANCI, katilimciId: null, eslesti: false },
    ]);
    expect(yetkili.uyeKimlikleri).toEqual([ALI]);
  });
});

function bagimliliklar(
  ek: Partial<MarketplaceOkumaBagimliliklari> = {},
): MarketplaceOkumaBagimliliklari {
  return {
    izinVar: vi.fn(async () => true),
    kisiGorebilir: vi.fn(async () => true),
    oku: vi.fn(async () => [satir()]),
    ortakKatilimcilar: vi.fn(async () => new Set([ALI, AYSE])),
    ortakSprintler: vi.fn(async () => new Set([3])),
    eslesmeyenleriYaz: vi.fn(async () => {}),
    logYaz: vi.fn(async () => {}),
    simdi: () => new Date("2026-12-09T01:30:00Z"),
    ...ek,
  };
}

describe("marketplaceUrunleriniOku", () => {
  it("izni olmayan kullanıcı için görünüme gitmez", async () => {
    const b = bagimliliklar({ izinVar: vi.fn(async () => false) });
    expect(await marketplaceUrunleriniOku(b)).toEqual({ durum: "yetkisiz" });
    expect(b.oku).not.toHaveBeenCalled();
    expect(b.kisiGorebilir).not.toHaveBeenCalled();
  });

  it("kişi görme yetkisi kapalıysa dönen ürünlerde uyeKimlikleri boş olur", async () => {
    const b = bagimliliklar({ kisiGorebilir: vi.fn(async () => false) });
    const sonuc = await marketplaceUrunleriniOku(b);
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;
    expect(sonuc.urunler[0].uyeKimlikleri).toEqual([]);
  });

  it("görünüm yoksa ekranı kırmadan gorunum_yok döner", async () => {
    const b = bagimliliklar({ oku: vi.fn(async () => null) });
    expect(await marketplaceUrunleriniOku(b)).toEqual({ durum: "gorunum_yok" });
    expect(b.logYaz).not.toHaveBeenCalled();
  });

  it("okuma ya da izin sorgusu hata verirse hata mesajı döner", async () => {
    const okumaHatali = bagimliliklar({
      oku: vi.fn(async () => {
        throw new Error("bağlantı koptu");
      }),
    });
    expect(await marketplaceUrunleriniOku(okumaHatali)).toEqual({
      durum: "hata",
      mesaj: OKUMA_HATASI_MESAJI,
    });
    // Başarısız okuma da log'a nedeniyle yazılır (T-13.1).
    expect(okumaHatali.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({
        sonuc: "failed",
        islenen: 0,
        reddedilen: 0,
        hatalar: [{ kod: "OKUMA", asama: "okuma", neden: "bağlantı koptu" }],
      }),
    );

    const izinHatali = bagimliliklar({
      izinVar: vi.fn(async () => {
        throw new Error("yetki sorgusu başarısız");
      }),
    });
    expect((await marketplaceUrunleriniOku(izinHatali)).durum).toBe("hata");
    expect(izinHatali.oku).not.toHaveBeenCalled();
    // İzin sorgusu kaynağın okunması değildir; log yazılmaz (360 ile aynı).
    expect(izinHatali.logYaz).not.toHaveBeenCalled();
  });

  it("log yazılamaması okumayı durdurmaz (T-13.1)", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const b = bagimliliklar({
        logYaz: vi.fn(async () => {
          throw new Error("Aktarım log'u yazılamadı: x");
        }),
      });
      expect((await marketplaceUrunleriniOku(b)).durum).toBe("tamam");
    } finally {
      log.mockRestore();
    }
  });

  it("geçersiz satırı raporlar, eşleşmeyeni yazar, okumayı kısmi başarılı loglar", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [
        satir(),
        satir({ status: "draft" }),
        satir({
          product_id: URUN_2,
          sprint_id: 77,
          member_user_ids: [YABANCI],
        }),
      ]),
    });
    const sonuc = await marketplaceUrunleriniOku(b);
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;

    expect(sonuc.urunler).toHaveLength(2);
    expect(sonuc.hatalar.map((h) => [h.sira, h.kod])).toEqual([[2, "E04"]]);
    expect(sonuc.eslesmeyenSayisi).toBe(2);
    expect(b.ortakKatilimcilar).toHaveBeenCalledWith([ALI, AYSE, YABANCI]);
    expect(b.ortakSprintler).toHaveBeenCalledWith([3, 77]);
    expect(b.eslesmeyenleriYaz).toHaveBeenCalledWith([
      expect.objectContaining({
        kaynak: "marketplace",
        kaynakKayitKimligi: YABANCI,
        alan: "participant",
      }),
      expect.objectContaining({
        kaynak: "marketplace",
        kaynakKayitKimligi: "77",
        alan: "sprint",
      }),
    ]);
    expect(b.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({
        sonuc: "partial",
        islenen: 2,
        reddedilen: 1,
      }),
    );
  });

  it("bütün satırlar geçerliyse başarılı, hiçbiri geçerli değilse başarısız loglar", async () => {
    const iyi = bagimliliklar();
    await marketplaceUrunleriniOku(iyi);
    expect(iyi.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({ sonuc: "success", islenen: 1, reddedilen: 0 }),
    );
    expect(iyi.eslesmeyenleriYaz).not.toHaveBeenCalled();

    const kotu = bagimliliklar({
      oku: vi.fn(async () => [satir({ status: "pending" })]),
    });
    await marketplaceUrunleriniOku(kotu);
    expect(kotu.logYaz).toHaveBeenCalledWith(
      expect.objectContaining({ sonuc: "failed", islenen: 0, reddedilen: 1 }),
    );
    expect(kotu.ortakKatilimcilar).not.toHaveBeenCalled();
    expect(kotu.ortakSprintler).not.toHaveBeenCalled();
  });
});

// divizyon-veri'deki izleme.unmatched_records check kısıtları.
const KISIT = {
  source: ["gunluk", "degerlendirme", "marketplace", "clickup"],
  field: ["participant", "team", "sprint"],
  reason: ["no_match", "multiple_candidates"],
};

describe("eşleşmeyen kayıt unmatched_records kısıtlarına uyuyor", () => {
  it("yazılan her kayıt kısıttaki değerlerden oluşur", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [
        satir({ sprint_id: 88, member_user_ids: [YABANCI] }),
        satir({
          product_id: URUN_2,
          sprint_id: 88,
          member_user_ids: [YABANCI],
        }),
      ]),
    });
    expect((await marketplaceUrunleriniOku(b)).durum).toBe("tamam");
    const yazilan = vi
      .mocked(b.eslesmeyenleriYaz)
      .mock.calls.flatMap(([kayitlar]) => kayitlar);
    expect(yazilan).toHaveLength(2);
    for (const k of yazilan) {
      expect(KISIT.source).toContain(k.kaynak);
      expect(KISIT.field).toContain(k.alan);
      expect(KISIT.reason).toContain(k.neden);
    }
  });
});

describe("ürün bağlantısı, ilk yayın tarihi ve geçmiş dönem (T-4.6)", () => {
  const LISTELER = {
    ortakKatilimcilar: new Set([ALI, AYSE]),
    ortakSprintler: new Set([3]),
  };

  it("üç alan okunur: product_path, published_at (ilk yayın) ve is_past_period", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({
        is_past_period: true,
        published_at: "2026-11-06T09:00:00+00:00",
      }),
    ]);
    expect(hatalar).toEqual([]);
    const [urun] = urunleriDonustur(satirlar, {
      ...LISTELER,
      siteAdresi: "https://marketplace.example",
    }).urunler;
    expect(urun).toMatchObject({
      urunYolu: "/showcase/divizyon-asistan",
      baglanti: "https://marketplace.example/showcase/divizyon-asistan",
      ilkYayinTarihi: "2026-11-06T09:00:00+00:00",
      gecmisDonem: true,
    });
  });

  it("ürün adı Marketplace sayfasına bağlanır; product_path boşsa bağlantı yok", () => {
    const { satirlar } = satirlariDogrula([
      satir({ product_id: URUN_1, product_path: null }),
      satir({
        product_id: URUN_2,
        name: "Başka",
        product_path: "/showcase/baska",
      }),
    ]);
    const { urunler } = urunleriDonustur(satirlar, {
      ...LISTELER,
      siteAdresi: "https://marketplace.example/",
    });
    const bul = (id: string) => urunler.find((u) => u.id === id);
    expect(bul(URUN_1)).toMatchObject({ urunYolu: null, baglanti: null });
    expect(bul(URUN_2)?.baglanti).toBe(
      "https://marketplace.example/showcase/baska",
    );
  });

  it("ortamın Marketplace adresi tanımlı değilse bağlantı yok", () => {
    expect(urunBaglantisi("/showcase/x", null)).toBeNull();
    expect(urunBaglantisi("/showcase/x", undefined)).toBeNull();
    expect(urunBaglantisi(null, "https://marketplace.example")).toBeNull();
    expect(urunBaglantisi("/showcase/x", "https://m.example/alt/yol")).toBe(
      "https://m.example/showcase/x",
    );
  });

  it("product_path '/' ile başlamıyorsa E02, is_past_period eksikse E01, boolean değilse E02", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ product_path: "https://baska.site/x" }),
      satir({ is_past_period: undefined }),
      satir({ is_past_period: "evet" }),
    ]);
    expect(satirlar).toEqual([]);
    expect(hatalar.map((h) => [h.sira, h.kod])).toEqual([
      [1, "E02"],
      [2, "E01"],
      [3, "E02"],
    ]);
  });

  it("geçmiş dönem ürünü listede kalır ama yayın sayısına girmez", () => {
    const { satirlar } = satirlariDogrula([
      satir({ product_id: URUN_1, is_past_period: true }),
      satir({ product_id: URUN_2, name: "Bu dönem", is_past_period: false }),
    ]);
    const { urunler } = urunleriDonustur(satirlar, LISTELER);
    expect(urunler).toHaveLength(2);
    expect(sayimaGirenUrunler(urunler).map((u) => u.id)).toEqual([URUN_2]);
    expect(GECMIS_DONEM_ETIKETI).toBe("Geçmiş dönem");
  });

  it("okuma sırasında ortamın adresi bağımlılıktan alınır", async () => {
    const b: MarketplaceOkumaBagimliliklari = {
      izinVar: vi.fn(async () => true),
      kisiGorebilir: vi.fn(async () => true),
      oku: vi.fn(async () => [satir()]),
      ortakKatilimcilar: vi.fn(async () => new Set([ALI, AYSE])),
      ortakSprintler: vi.fn(async () => new Set([3])),
      eslesmeyenleriYaz: vi.fn(async () => {}),
      logYaz: vi.fn(async () => {}),
      siteAdresi: () => "https://marketplace.example",
    };
    const sonuc = await marketplaceUrunleriniOku(b);
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;
    expect(sonuc.urunler[0].baglanti).toBe(
      "https://marketplace.example/showcase/divizyon-asistan",
    );
  });
});

describe("ürün kartı alanları (E4-T09, dv#302)", () => {
  const listeler = {
    ortakKatilimcilar: new Set<string>(),
    ortakSprintler: new Set<number>(),
  };
  const donustur = (ek: Record<string, unknown>) => {
    const { satirlar, hatalar } = satirlariDogrula([satir(ek)]);
    expect(hatalar).toEqual([]);
    return urunleriDonustur(satirlar, listeler).urunler[0];
  };

  it("kategori adını, platformları, etiketleri ve görselleri (önce kapak) okur", () => {
    const u = donustur({
      category: "ai",
      category_label: "Yapay zekâ",
      platform_labels: ["Web", "Mobil"],
      technology_labels: ["React", "Python"],
      cover_image_key: "urun/kapak.webp",
      gallery_image_keys: ["urun/g1.webp", "urun/g2.webp"],
    });
    expect(u.kategori).toBe("Yapay zekâ");
    expect(u.platformlar).toEqual(["Web", "Mobil"]);
    expect(u.teknolojiler).toEqual(["React", "Python"]);
    expect(u.gorselAnahtarlari).toEqual([
      "urun/kapak.webp",
      "urun/g1.webp",
      "urun/g2.webp",
    ]);
  });

  it("kategorisi boş üründe kategori null; boş listeler ve kapaksız ürün hata vermez", () => {
    const u = donustur({
      category: null,
      category_label: null,
      platform_labels: null,
      technology_labels: [],
      cover_image_key: null,
      gallery_image_keys: ["urun/g1.webp"],
    });
    expect(u.kategori).toBeNull();
    expect(u.platformlar).toEqual([]);
    expect(u.teknolojiler).toEqual([]);
    expect(u.gorselAnahtarlari).toEqual(["urun/g1.webp"]);
  });

  it("görselsiz ürün de listelenir", () => {
    expect(donustur({}).gorselAnahtarlari).toEqual([]);
  });

  it("en çok 5 teknoloji etiketi alır", () => {
    const u = donustur({
      technology_labels: ["A", "B", "C", "D", "E", "F"],
    });
    expect(u.teknolojiler).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("liste yerine metin gelirse satır E02 ile reddedilir", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ platform_labels: "Web" }),
    ]);
    expect(satirlar).toEqual([]);
    expect(hatalar.map((h) => h.kod)).toContain("E02");
  });
});
