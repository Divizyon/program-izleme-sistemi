import { describe, expect, it } from "vitest";

import { gerceklesenUrunSayimi } from "@/lib/gerceklesen-urun-sayimi";
import type { MarketplaceUrunu } from "@/lib/marketplace-urunleri";

import {
  filtrele,
  olgunlukDagilimi,
  urunSatiri,
  type SprintBilgisi,
} from "./urunler";

// Epic 6'nın gerçekleşen ürün sayımı (E6-T10), ürünün sprintini ve olgunluğunu
// Ürünler ekranındakiyle (Epic 4) aynı hesaplamalıdır. Bu test iki tarafı
// aynı ürünlerde karşılaştırır.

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
    uyeler: [],
    uyeKimlikleri: [],
    ilkYayinTarihi: "2026-12-10T10:00:00Z",
    durum: "published",
    urunYolu: null,
    baglanti: null,
    gecmisDonem: false,
    guncellemeTarihi: "2026-12-10T10:00:00Z",
    kategori: null,
    platformlar: [],
    teknolojiler: [],
    gorselAnahtarlari: [],
    ...ek,
  };
}

const SPRINTLER = new Map<string, SprintBilgisi>([
  [
    "2",
    { id: "2", ad: "Sprint 2", baslangic: "2026-12-01", bitis: "2026-12-14" },
  ],
  [
    "3",
    { id: "3", ad: "Sprint 3", baslangic: "2026-12-15", bitis: "2026-12-28" },
  ],
]);

const URUNLER = [
  urun("a", { sprintId: 3, olgunluk: "beta" }),
  urun("b", { sprintId: 2, olgunluk: "live" }),
  urun("c", { sprintEslesme: "eslesmedi", sprintId: null, olgunluk: null }),
  urun("d", {
    sprintEslesme: "yok",
    sprintId: null,
    kaynak: "team_project",
    olgunluk: "demo",
    durum: "archived",
  }),
  urun("e", { sprintId: 3, olgunluk: "discontinued" }),
];

describe("gerçekleşen ürün sayımı, Ürünler ekranıyla (Epic 4) aynı sprint ve olgunluk", () => {
  const satirlar = URUNLER.map((u) => urunSatiri(u, SPRINTLER, new Map()));
  const sayim = gerceklesenUrunSayimi(URUNLER, {
    baslangic: "2026-12-01",
    bitis: "2026-12-31",
  });

  it("olgunluk dağılımı Epic 4'ün dağılımıyla aynıdır", () => {
    const dagilim = olgunlukDagilimi(
      filtrele(satirlar, {
        durumlar: ["published", "archived"],
        sprintId: null,
        olgunluk: null,
      }),
    );
    expect(sayim.olgunlukBazinda).toEqual(dagilim.seviyeler);
    expect(sayim.olgunluksuz).toBe(dagilim.seviyesiz);
    expect(sayim.toplam).toBe(dagilim.sayilan);
  });

  it("sprint kırılımı, ürün satırının sprint hücresiyle aynıdır", () => {
    const hucreSayisi = (durum: string, id?: string) =>
      satirlar.filter(
        (s) =>
          s.sprint.durum === durum &&
          (id === undefined ||
            (s.sprint.durum === "eslesti" && s.sprint.id === id)),
      ).length;
    for (const { sprintId, sayi } of sayim.sprintBazinda) {
      expect(sayi).toBe(hucreSayisi("eslesti", sprintId));
    }
    expect(sayim.sprintEslesmeyen).toBe(hucreSayisi("eslesmedi"));
    expect(sayim.sprintsiz).toBe(hucreSayisi("yok"));
  });
});
