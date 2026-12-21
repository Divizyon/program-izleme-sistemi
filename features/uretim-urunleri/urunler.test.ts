import { describe, expect, it } from "vitest";

import type { MarketplaceUrunu } from "@/lib/marketplace-urunleri";

import {
  filtrele,
  olgunlukDagilimi,
  seviyeSec,
  sprintEtiketi,
  ekipAdiMetni,
  kartAltYazisi,
  sprintSecenekleri,
  urunSatiri,
  VARSAYILAN_FILTRE,
  type SprintBilgisi,
  type UrunSatiri,
} from "./urunler";

function urun(
  id: string,
  ek: Partial<MarketplaceUrunu> = {},
): MarketplaceUrunu {
  return {
    id,
    ad: `Ürün ${id}`,
    olgunluk: "beta",
    kaynak: "sprint_case",
    sprintId: 3,
    sprintEslesme: "eslesti",
    uyeler: [{ kaynakKimlik: "u1", katilimciId: "u1", eslesti: true }],
    uyeKimlikleri: ["u1"],
    ilkYayinTarihi: "2026-12-01T10:00:00Z",
    durum: "published",
    urunYolu: `/showcase/urun-${id}`,
    baglanti: `https://market.example/showcase/urun-${id}`,
    gecmisDonem: false,
    guncellemeTarihi: "2026-12-10T10:00:00Z",
    kategori: null,
    platformlar: [],
    teknolojiler: [],
    gorselAnahtarlari: [],
    ...ek,
  };
}

const SPRINTLER: SprintBilgisi[] = [
  { id: "4", ad: "Sprint 4", baslangic: "2026-12-08", bitis: "2026-12-21" },
  { id: "3", ad: "Sprint 3", baslangic: "2026-11-24", bitis: "2026-12-07" },
  { id: "9", ad: "Sprint 9", baslangic: "2027-03-01", bitis: "2027-03-14" },
];
const SPRINT_HARITASI = new Map(SPRINTLER.map((s) => [s.id, s]));
const ADLAR = new Map([
  ["u1", "Ali Yılmaz"],
  ["u2", "Ece Kaya"],
]);

const ham: MarketplaceUrunu[] = [
  urun("1", { ilkYayinTarihi: "2026-12-10T21:30:00Z" }), // TR: 11.12
  urun("2", {
    olgunluk: "demo",
    sprintId: 4,
    ilkYayinTarihi: "2026-12-05T10:00:00Z",
  }),
  // Ortak listede olmayan sprint ve üye.
  urun("3", {
    olgunluk: "live",
    sprintId: null,
    sprintEslesme: "eslesmedi",
    uyeler: [
      { kaynakKimlik: "u2", katilimciId: "u2", eslesti: true },
      { kaynakKimlik: "x9", katilimciId: null, eslesti: false },
    ],
    ilkYayinTarihi: "2026-12-07T10:00:00Z",
  }),
  // Sprint case olmayan ürün: sprint boş, eşleşmedi sayılmaz.
  urun("4", {
    olgunluk: "discontinued",
    kaynak: "team_project",
    sprintId: null,
    sprintEslesme: "yok",
    baglanti: null,
    ilkYayinTarihi: null,
  }),
  // Arşivlenmiş.
  urun("5", { durum: "archived", ilkYayinTarihi: "2026-11-20T10:00:00Z" }),
  // Geçmiş dönem.
  urun("6", {
    gecmisDonem: true,
    olgunluk: "live",
    ilkYayinTarihi: "2025-05-01T10:00:00Z",
  }),
  // Seviyesi boş.
  urun("7", { olgunluk: null, ilkYayinTarihi: "2026-11-30T10:00:00Z" }),
];

const SATIRLAR: UrunSatiri[] = ham.map((u) =>
  urunSatiri(u, SPRINT_HARITASI, ADLAR),
);
const bul = (id: string) => SATIRLAR.find((s) => s.id === id)!;

describe("ürün satırı (AC-06.1, 06.4–06.6, 06.9)", () => {
  it("yedi alanı taşır", () => {
    expect(bul("2")).toMatchObject({
      ad: "Ürün 2",
      uyeler: ["Ali Yılmaz"],
      sprint: { durum: "eslesti", id: "4", ad: "Sprint 4" },
      olgunlukAdi: "Demo",
      kaynakAdi: "Sprint case",
      ilkYayinMetni: "05.12.2026",
      durumAdi: "Yayımlandı",
    });
  });

  it("ilk yayın günü Türkiye saatiyle", () => {
    expect(bul("1").ilkYayinMetni).toBe("11.12.2026");
    expect(bul("4").ilkYayinMetni).toBe("Belirtilmemiş");
  });

  it("ortak listede olmayan sprint ve üye 'Eşleşmedi'", () => {
    expect(bul("3").sprint).toEqual({ durum: "eslesmedi" });
    expect(bul("3").uyeler).toEqual(["Ece Kaya", "Eşleşmedi"]);
  });

  it("Sprint case olmayan ürünün sprint alanı boş, eşleşmedi değil", () => {
    expect(bul("4").sprint).toEqual({ durum: "yok" });
    expect(bul("4").kaynakAdi).toBe("Ekip projesi");
  });

  it("bağlantısı olmayan ürün bağlantısız", () => {
    expect(bul("1").baglanti).toBe("https://market.example/showcase/urun-1");
    expect(bul("4").baglanti).toBeNull();
  });

  it("görüntülenme bilgisi ve üye kimlikleri ekran modelinde yok", () => {
    const s = bul("1");
    expect(Object.keys(s)).not.toContain("uyeKimlikleri");
    expect(JSON.stringify(s)).not.toMatch(/goruntulen|view/i);
  });

  it("sprint adı ve tarih aralığı", () => {
    expect(sprintEtiketi(SPRINTLER[0])).toBe(
      "Sprint 4 · 08.12.2026 – 21.12.2026",
    );
  });
});

describe("liste filtreleri ve sıralama (AC-06.2, 06.3)", () => {
  it("açılışta yalnızca yayımlanmış ürünler, ilk yayın tarihi yeniden eskiye, tarihsizler sonda", () => {
    expect(filtrele(SATIRLAR, VARSAYILAN_FILTRE).map((u) => u.id)).toEqual([
      "1",
      "3",
      "2",
      "7",
      "6",
      "4",
    ]);
  });

  it("arşivlenmiş ürün yalnızca 'Arşivlendi' filtresiyle görünür", () => {
    const f = { ...VARSAYILAN_FILTRE, durumlar: ["archived"] as const };
    expect(filtrele(SATIRLAR, f).map((u) => u.id)).toEqual(["5"]);
    const ikisi = {
      ...VARSAYILAN_FILTRE,
      durumlar: ["published", "archived"] as const,
    };
    expect(filtrele(SATIRLAR, ikisi)).toHaveLength(7);
  });

  it("sprint ve olgunluk seviyesine göre süzülür", () => {
    expect(
      filtrele(SATIRLAR, { ...VARSAYILAN_FILTRE, sprintId: "4" }).map(
        (u) => u.id,
      ),
    ).toEqual(["2"]);
    expect(
      filtrele(SATIRLAR, { ...VARSAYILAN_FILTRE, olgunluk: "live" }).map(
        (u) => u.id,
      ),
    ).toEqual(["3", "6"]);
  });

  it("sprint filtresi yalnızca ürünlerin eşleşen sprintlerini başlangıç sırasıyla sunar", () => {
    expect(sprintSecenekleri(SATIRLAR, SPRINTLER).map((s) => s.id)).toEqual([
      "3",
      "4",
    ]);
  });
});

describe("olgunluk dağılımı (AC-06.7, 07.1–07.4)", () => {
  it("dört seviye; geçmiş dönem girmez; toplam sayılan ürüne eşit", () => {
    const d = olgunlukDagilimi(filtrele(SATIRLAR, VARSAYILAN_FILTRE));
    expect(d.seviyeler.map((s) => [s.ad, s.sayi])).toEqual([
      ["Demo", 1],
      ["Beta", 1],
      ["Yayında", 1],
      ["Durduruldu", 1],
    ]);
    // Listede 6 ürün var; geçmiş dönem ürünü (6) sayılmaz.
    expect(d.sayilan).toBe(5);
    expect(d.seviyesiz).toBe(1);
    const toplam = d.seviyeler.reduce((t, s) => t + s.sayi, 0);
    expect(toplam + d.seviyesiz).toBe(d.sayilan);
  });

  it("geçmiş dönem ürünü listede kalır ama sayılmaz", () => {
    const liste = filtrele(SATIRLAR, VARSAYILAN_FILTRE);
    expect(liste.map((u) => u.id)).toContain("6");
    expect(bul("6").gecmisDonem).toBe(true);
  });

  it("filtre değişince dağılım değişir", () => {
    const d = olgunlukDagilimi(
      filtrele(SATIRLAR, { ...VARSAYILAN_FILTRE, sprintId: "3" }),
    );
    expect(d.seviyeler.map((s) => s.sayi)).toEqual([0, 1, 0, 0]);
    expect(d.sayilan).toBe(2);
  });

  it("seviyeye tıklayınca liste o seviyeye süzülür; tekrar tıklayınca kalkar", () => {
    const f = seviyeSec(VARSAYILAN_FILTRE, "demo");
    expect(f.olgunluk).toBe("demo");
    expect(filtrele(SATIRLAR, f).map((u) => u.id)).toEqual(["2"]);
    expect(seviyeSec(f, "demo").olgunluk).toBeNull();
    expect(seviyeSec(f, "beta").olgunluk).toBe("beta");
  });
});

describe("ürün kartı (E4-T09)", () => {
  it("kartın alt yazısı: kategori · ekip; kategori boşsa yalnızca ekip", () => {
    expect(kartAltYazisi({ kategori: "Web", ekipAdi: "Ekip 4" })).toBe(
      "Web · Ekip 4",
    );
    expect(kartAltYazisi({ kategori: null, ekipAdi: "Bireysel" })).toBe(
      "Bireysel",
    );
  });

  it("ekip adı: Bireysel, ekip adı ya da kenar durum metni", () => {
    const adlar = new Map([[4, "Squad 04"]]);
    expect(ekipAdiMetni({ tur: "bireysel" }, adlar)).toBe("Bireysel");
    expect(ekipAdiMetni({ tur: "ekip", ekipId: 4 }, adlar)).toBe("Squad 04");
    expect(ekipAdiMetni({ tur: "birdenFazlaEkip" }, adlar)).toBe(
      "Birden fazla ekip",
    );
    expect(ekipAdiMetni({ tur: "ekibiBelirlenemeyen" }, adlar)).toBe(
      "Ekibi belirlenemeyen",
    );
  });

  it("görseller sırayı korur; bağlantısı üretilemeyen görsel düşer", () => {
    const s = urunSatiri(
      urun("k", {
        kategori: "Web",
        platformlar: ["Web"],
        teknolojiler: ["React"],
        gorselAnahtarlari: ["kapak", "g1", "g2"],
      }),
      SPRINT_HARITASI,
      ADLAR,
      {
        ekipAdi: "Bireysel",
        gorselBaglantilari: new Map([
          ["kapak", "https://depo.example/kapak?imza"],
          ["g2", "https://depo.example/g2?imza"],
        ]),
      },
    );
    expect(s.gorseller).toEqual([
      "https://depo.example/kapak?imza",
      "https://depo.example/g2?imza",
    ]);
    expect(s.kategori).toBe("Web");
    expect(s.ekipAdi).toBe("Bireysel");
    expect(s.platformlar).toEqual(["Web"]);
    expect(s.teknolojiler).toEqual(["React"]);
  });
});
