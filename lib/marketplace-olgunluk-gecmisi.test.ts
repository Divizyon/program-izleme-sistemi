import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

import {
  gecmisleriDonustur,
  OKUMA_HATASI_MESAJI,
  OLGUNLUK_GECMISI_KOLONLARI,
  olgunlukGecmisiniOku,
  satirlariDogrula,
  type OlgunlukOkumaBagimliliklari,
} from "./marketplace-olgunluk-gecmisi";

const URUN_1 = "11111111-1111-4111-8111-111111111111";
const URUN_2 = "22222222-2222-4222-8222-222222222222";
const KISI = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

function satir(ek: Record<string, unknown> = {}) {
  return {
    event_id: 1,
    product_id: URUN_1,
    previous_maturity: null,
    new_maturity: "demo",
    changed_at: "2026-12-01T09:00:00+00:00",
    is_baseline: false,
    ...ek,
  };
}

describe("satirlariDogrula", () => {
  it("geçerli satırları kabul eder; ilk seçimde ve temizlemede boş seviyeye izin verir", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir(),
      satir({
        event_id: "9007199254740",
        previous_maturity: "demo",
        new_maturity: null,
        is_baseline: true,
      }),
    ]);
    expect(hatalar).toEqual([]);
    expect(satirlar).toHaveLength(2);
    expect(satirlar[0]).toMatchObject({
      event_id: 1,
      new_maturity: "demo",
      is_baseline: false,
    });
    expect(satirlar[0].previous_maturity).toBeUndefined();
    expect(satirlar[1]).toMatchObject({
      event_id: 9007199254740,
      previous_maturity: "demo",
      is_baseline: true,
    });
    expect(satirlar[1].new_maturity).toBeUndefined();
  });

  it("geçersiz satırı sırası ve koduyla raporlar, diğerlerini okumaya devam eder", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir(),
      satir({ product_id: "urun-1" }),
      satir({ changed_at: "dün" }),
      satir({ is_baseline: null }),
      satir({ event_id: 0 }),
    ]);
    expect(satirlar).toHaveLength(1);
    expect(hatalar.map((h) => [h.sira, h.alan, h.kod])).toEqual([
      [2, "product_id", "E02"],
      [3, "changed_at", "E02"],
      [4, "is_baseline", "E01"],
      [5, "event_id", "E02"],
    ]);
  });
});

describe("changed_by hiçbir katmanda okunmaz", () => {
  it("sorgu kolonlarında yok", () => {
    expect(OLGUNLUK_GECMISI_KOLONLARI).not.toContain("changed_by");
    expect(OLGUNLUK_GECMISI_KOLONLARI).toEqual([
      "event_id",
      "product_id",
      "previous_maturity",
      "new_maturity",
      "changed_at",
      "is_baseline",
    ]);
  });

  it("görünüm gönderse bile doğrulanmış satıra ve panel modeline girmez", () => {
    const { satirlar } = satirlariDogrula([satir({ changed_by: KISI })]);
    expect(satirlar[0]).not.toHaveProperty("changed_by");
    const gecmis = gecmisleriDonustur(satirlar);
    expect(JSON.stringify(gecmis)).not.toContain(KISI);
  });

  it("depo dosyası kolonu adıyla anmaz, sorguyu ortak kolon listesinden kurar", () => {
    const depo = readFileSync(
      fileURLToPath(
        new URL("./supabase/marketplace-olgunluk-deposu.ts", import.meta.url),
      ),
      "utf8",
    );
    expect(depo).not.toContain("changed_by");
    expect(depo).toContain(".select(OLGUNLUK_GECMISI_KOLONLARI.join");
  });
});

describe("gecmisleriDonustur", () => {
  it("geçmişi ürün bazında, ilk seçim dahil, changed_at ve event_id sırasıyla verir", () => {
    const { satirlar } = satirlariDogrula([
      satir({
        event_id: 4,
        previous_maturity: "beta",
        new_maturity: "mvp",
        changed_at: "2026-12-20T09:00:00Z",
      }),
      satir({ event_id: 7, product_id: URUN_2, new_maturity: "fikir" }),
      satir({
        event_id: 3,
        previous_maturity: "demo",
        new_maturity: "beta",
        changed_at: "2026-12-08T09:00:00Z",
      }),
      satir({ event_id: 2, changed_at: "2026-12-01T09:00:00Z" }),
      // Aynı anda iki olay: event_id belirler.
      satir({
        event_id: 5,
        previous_maturity: "mvp",
        new_maturity: "urun",
        changed_at: "2026-12-20T09:00:00Z",
      }),
    ]);
    const gecmis = gecmisleriDonustur(satirlar);

    expect(gecmis.map((g) => g.urunId)).toEqual([URUN_1, URUN_2]);
    expect(
      gecmis[0].gecisler.map((g) => [g.id, g.oncekiSeviye, g.yeniSeviye]),
    ).toEqual([
      [2, null, "demo"],
      [3, "demo", "beta"],
      [4, "beta", "mvp"],
      [5, "mvp", "urun"],
    ]);
  });

  it("önceki seviyede kalınan günü Türkiye takvim günüyle hesaplar", () => {
    const { satirlar } = satirlariDogrula([
      // 1 Aralık 23:30 TR
      satir({ event_id: 1, changed_at: "2026-12-01T20:30:00Z" }),
      // 8 Aralık 00:30 TR → 7 gün (UTC'de 6 gün 4 saat olsa da)
      satir({
        event_id: 2,
        previous_maturity: "demo",
        new_maturity: "beta",
        changed_at: "2026-12-07T21:30:00Z",
      }),
      // aynı gün içinde geçiş → 0 gün
      satir({
        event_id: 3,
        previous_maturity: "beta",
        new_maturity: "mvp",
        changed_at: "2026-12-08T10:00:00Z",
      }),
    ]);
    const [{ gecisler }] = gecmisleriDonustur(satirlar);
    expect(gecisler.map((g) => g.oncekiSeviyedeGun)).toEqual([null, 7, 0]);
  });

  it("tahmini başlangıcı ayırt eder ve süreye katmaz", () => {
    const { satirlar } = satirlariDogrula([
      satir({
        event_id: 1,
        new_maturity: "demo",
        changed_at: "2026-10-01T09:00:00Z",
        is_baseline: true,
      }),
      satir({
        event_id: 2,
        previous_maturity: "demo",
        new_maturity: "beta",
        changed_at: "2026-12-01T09:00:00Z",
      }),
      satir({
        event_id: 3,
        previous_maturity: "beta",
        new_maturity: "mvp",
        changed_at: "2026-12-11T09:00:00Z",
      }),
    ]);
    const [{ gecisler }] = gecmisleriDonustur(satirlar);
    expect(gecisler.map((g) => [g.tahmini, g.oncekiSeviyedeGun])).toEqual([
      [true, null],
      // Demo'nun başlangıcı tahmini: 61 gün gösterilmez.
      [false, null],
      [false, 10],
    ]);
  });

  it("boş girdide boş liste döner", () => {
    expect(gecmisleriDonustur([])).toEqual([]);
  });
});

function bagimliliklar(
  ek: Partial<OlgunlukOkumaBagimliliklari> = {},
): OlgunlukOkumaBagimliliklari {
  return {
    izinVar: vi.fn(async () => true),
    oku: vi.fn(async () => [satir()]),
    ...ek,
  };
}

describe("olgunlukGecmisiniOku", () => {
  it("izni olmayan kullanıcı için görünüme gitmez", async () => {
    const b = bagimliliklar({ izinVar: vi.fn(async () => false) });
    expect(await olgunlukGecmisiniOku(b)).toEqual({ durum: "yetkisiz" });
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("görünüm yoksa ekranı kırmadan gorunum_yok döner", async () => {
    const b = bagimliliklar({ oku: vi.fn(async () => null) });
    expect(await olgunlukGecmisiniOku(b)).toEqual({ durum: "gorunum_yok" });
  });

  it("okuma ya da izin sorgusu hata verirse hata mesajı döner", async () => {
    const okumaHatali = bagimliliklar({
      oku: vi.fn(async () => {
        throw new Error("bağlantı koptu");
      }),
    });
    expect(await olgunlukGecmisiniOku(okumaHatali)).toEqual({
      durum: "hata",
      mesaj: OKUMA_HATASI_MESAJI,
    });

    const izinHatali = bagimliliklar({
      izinVar: vi.fn(async () => {
        throw new Error("yetki sorgusu başarısız");
      }),
    });
    expect((await olgunlukGecmisiniOku(izinHatali)).durum).toBe("hata");
    expect(izinHatali.oku).not.toHaveBeenCalled();
  });

  it("geçerli satırları geçmişe dönüştürür, geçersizleri raporlar", async () => {
    const b = bagimliliklar({
      oku: vi.fn(async () => [satir(), satir({ event_id: "x" })]),
    });
    const sonuc = await olgunlukGecmisiniOku(b);
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;
    expect(sonuc.gecmisler).toEqual([
      {
        urunId: URUN_1,
        gecisler: [
          {
            id: 1,
            oncekiSeviye: null,
            yeniSeviye: "demo",
            tarih: "2026-12-01T09:00:00+00:00",
            tahmini: false,
            oncekiSeviyedeGun: null,
          },
        ],
      },
    ]);
    expect(sonuc.hatalar.map((h) => [h.sira, h.alan, h.kod])).toEqual([
      [2, "event_id", "E02"],
    ]);
  });
});
