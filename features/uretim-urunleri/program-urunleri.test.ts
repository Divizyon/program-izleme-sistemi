import { describe, expect, it } from "vitest";

import { MARKETPLACE_ADRESI } from "@/lib/urun-kurallari";

import {
  altYazi,
  ikiSutun,
  kategoriler,
  kumulatif,
  ornekOlgunluk,
  programUrunleri,
} from "./program-urunleri";
import { donemler } from "./sprint-urunleri";

const satir = (
  id: string,
  ek: Partial<{
    kategori: string | null;
    olgunluk: "live" | "beta" | "demo" | "discontinued" | null;
    baglanti: string | null;
  }> = {},
) => ({
  id,
  ad: `Ürün ${id}`,
  kategori: "Web",
  olgunluk: "live" as const,
  baglanti: `https://mp.test/showcase/${id}`,
  uyeler: ["Elif Aydın", "Eşleşmedi"],
  ekipAdi: "Ekip Pusula",
  gorseller: [] as string[],
  ...ek,
});

const dalDonem = new Map([
  ["1", { dal: "yazilim", donem: "2025 Güz" }],
  ["2", { dal: "animasyon", donem: "2024 Güz" }],
  ["3", { dal: "yazilim", donem: "QA Dönem 2026" }],
  ["4", { dal: null, donem: "2025 Güz" }],
  ["5", { dal: "yeni_medya", donem: null }],
  ["6", { dal: "yazilim", donem: "2026 Bahar" }],
]);

const urunler = programUrunleri(
  [
    satir("1"),
    satir("2", { kategori: "2D animasyon", olgunluk: null }),
    satir("3"),
    satir("4"),
    satir("5"),
    satir("6", { kategori: null, olgunluk: "discontinued" }),
    satir("7"),
  ],
  dalDonem,
);

describe("programUrunleri", () => {
  it("yalnız gerçek dönemi ve programı olan ürünler; durdurulan da sayılır", () => {
    expect(urunler.map((u) => u.id)).toEqual(["1", "2", "6"]);
    expect(urunler[0]).toMatchObject({
      dal: "yazilim",
      donem: "2025 Güz",
      kategori: "Web",
      altYazi: "Elif Aydın · Ekip Pusula",
      gorsel: null,
    });
    expect(urunler[2]).toMatchObject({
      kategori: "Veri yok",
      olgunluk: "discontinued",
    });
  });
});

describe("kumulatif", () => {
  it("seçilen döneme kadar (dahil) başlayan ürünler", () => {
    const d = donemler(urunler);
    expect(d.map((x) => x.ad)).toEqual(["2024 Güz", "2025 Güz", "2026 Bahar"]);
    expect(kumulatif(urunler, d, 0).map((u) => u.id)).toEqual(["2"]);
    expect(kumulatif(urunler, d, 1).map((u) => u.id)).toEqual(["1", "2"]);
    expect(kumulatif(urunler, d, 2)).toHaveLength(3);
  });
});

describe("kategoriler", () => {
  it("çoktan aza, eşitse ada göre", () => {
    const u = programUrunleri(
      [
        satir("a", { kategori: "Mobil" }),
        satir("b", { kategori: "Web" }),
        satir("c", { kategori: "Web" }),
        satir("d", { kategori: "Araç" }),
      ],
      new Map(
        ["a", "b", "c", "d"].map((k) => [
          k,
          { dal: "yazilim", donem: "2025 Güz" },
        ]),
      ),
    );
    expect(kategoriler(u, "yazilim").filter((k) => k.sayi > 0)).toEqual([
      { ad: "Web", sayi: 2 },
      { ad: "Araç", sayi: 1 },
      { ad: "Mobil", sayi: 1 },
    ]);
    // Ürünü olmayan sabit kategoriler 0 ile sonda durur (23 Aralık).
    expect(
      kategoriler(u, "yazilim")
        .filter((k) => k.sayi === 0)
        .map((k) => k.ad),
    ).toEqual(["Araç/Kütüphane", "Blockchain", "Oyun", "Yapay zekâ"]);
  });

  it("başka dönemde ürünü olan kategori seçili dönemde 0 ile durur", () => {
    const u = programUrunleri(
      [satir("a", { kategori: "Video" }), satir("b", { kategori: "Fotoğraf" })],
      new Map([
        ["a", { dal: "yeni_medya", donem: "2024 Güz" }],
        ["b", { dal: "yeni_medya", donem: "2025 Güz" }],
      ]),
    );
    expect(kategoriler([u[0]!], "yeni_medya", u)).toEqual([
      { ad: "Video", sayi: 1 },
      { ad: "Fotoğraf", sayi: 0 },
    ]);
  });
});

describe("ikiSutun", () => {
  it("kutu, toplamı küçük ya da eşit sütuna girer", () => {
    const s = ikiSutun([{ sayi: 9 }, { sayi: 7 }, { sayi: 6 }, { sayi: 5 }]);
    expect(s.sol.map((k) => k.sayi)).toEqual([9, 5]);
    expect(s.sag.map((k) => k.sayi)).toEqual([7, 6]);
    expect([s.solOran, s.sagOran]).toEqual([14, 13]);
  });

  it("sütun dolunca kutu öbür sütuna geçer", () => {
    const s = ikiSutun(
      [19, 1, 1, 1, 1, 1].map((sayi) => ({ sayi })),
      4,
    );
    expect(s.sol.map((k) => k.sayi)).toEqual([19, 1]);
    expect(s.sag.map((k) => k.sayi)).toEqual([1, 1, 1, 1]);
  });

  it("boş sütunun oranı 1", () => {
    expect(ikiSutun([]).solOran).toBe(1);
  });
});

describe("altYazi", () => {
  it("üye yoksa yalnız ekip adı", () => {
    expect(altYazi([], "Bireysel")).toBe("Bireysel");
    expect(altYazi(["A B", "C D"], "Ekip")).toBe("A B, C D · Ekip");
  });
});

describe("ornekOlgunluk", () => {
  it("olgunluğu boş ürün her açılışta aynı örnek seviyeyi alır; gerçek seviye değişmez", () => {
    expect(urunler[1]!.olgunluk).toBe(ornekOlgunluk("2"));
    expect(ornekOlgunluk("2")).toBe(ornekOlgunluk("2"));
    expect(urunler[0]!.olgunluk).toBe("live");
  });

  it("dört seviyenin dördünü de üretir", () => {
    const seviyeler = Array.from({ length: 200 }, (_, i) =>
      ornekOlgunluk(`urun-${i}`),
    );
    expect(new Set(seviyeler).size).toBe(4);
  });
});

describe("bağlantı", () => {
  it("ürünün sayfası; yoksa Marketplace ana sayfası, durdurulan üründe de", () => {
    const [a, b] = programUrunleri(
      [
        satir("1", { olgunluk: "discontinued" }),
        satir("2", { baglanti: null }),
      ],
      dalDonem,
    );
    expect(a!.baglanti).toBe("https://mp.test/showcase/1");
    expect(b!.baglanti).toBe(MARKETPLACE_ADRESI);
  });
});
