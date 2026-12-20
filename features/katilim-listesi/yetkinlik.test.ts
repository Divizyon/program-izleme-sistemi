import { describe, expect, it } from "vitest";

import {
  ADSIZ_DONEM,
  donemYetkinlikleri,
  kisiYetkinlikleri,
  ortakDonemler,
} from "./yetkinlik";

const satir = (
  kisi: string,
  donem: string,
  yetkinlikId: number,
  ad: string | null,
  zaman = "2026-12-01T00:00:00Z",
  baslik: string | null = `Dönem ${donem}`,
) => ({
  period_id: donem,
  period_title: baslik,
  participant_id: kisi,
  competency_id: yetkinlikId,
  competency_name: ad,
  source_updated_at: zaman,
});

describe("kisiYetkinlikleri", () => {
  it("kişi ve döneme göre toplar; yetkinlikler 360 sırasıyla, dönemler en yeni önde", () => {
    const { kisiler, gecerli } = kisiYetkinlikleri([
      satir("k1", "d1", 2, "Teknik derinlik"),
      satir("k1", "d1", 1, "İletişim"),
      satir("k1", "d1", 1, "İletişim"),
      satir("k1", "d2", 1, "İletişim", "2026-12-10T00:00:00Z"),
      satir("k2", "d1", 3, "Sahiplik"),
    ]);
    expect(gecerli).toBe(5);
    expect(kisiler.k1!.map((d) => d.id)).toEqual(["d2", "d1"]);
    expect(kisiler.k1![1]!.yetkinlikler).toEqual([
      "İletişim",
      "Teknik derinlik",
    ]);
    expect(kisiler.k2![0]!.yetkinlikler).toEqual(["Sahiplik"]);
  });

  it("adı olmayan ya da şemaya uymayan satırı atlar; başlıksız dönem", () => {
    const { kisiler, gecerli } = kisiYetkinlikleri([
      satir("k1", "d1", 1, null),
      { period_id: "d1" },
      satir("k1", "d1", 2, "Sahiplik", undefined, null),
    ]);
    expect(gecerli).toBe(1);
    expect(kisiler.k1![0]).toMatchObject({
      baslik: ADSIZ_DONEM,
      yetkinlikler: ["Sahiplik"],
    });
  });
});

describe("karşılaştırma için birleşik", () => {
  const { kisiler } = kisiYetkinlikleri([
    satir("a", "d1", 1, "İletişim"),
    satir("a", "d1", 2, "Sahiplik"),
    satir("b", "d1", 3, "Geri bildirim"),
    satir("b", "d2", 1, "İletişim", "2026-12-15T00:00:00Z"),
  ]);

  it("dönemler birleşir, en yeni önde", () => {
    expect(ortakDonemler(kisiler, ["a", "b"]).map((d) => d.id)).toEqual([
      "d2",
      "d1",
    ]);
    expect(ortakDonemler(kisiler, ["yok"])).toEqual([]);
  });

  it("seçili dönemin yetkinlikleri birleşir, tekrar etmez", () => {
    expect(donemYetkinlikleri(kisiler, ["a", "b"], "d1")).toEqual([
      "İletişim",
      "Sahiplik",
      "Geri bildirim",
    ]);
  });
});
