import { describe, expect, it } from "vitest";

import { donemler, sprintUrunleri } from "./sprint-urunleri";

const ek = new Map([
  ["1", { dal: "yazilim", donem: "2025 Güz" }],
  ["2", { dal: "animasyon", donem: "2024 Güz" }],
  ["3", { dal: "yazilim", donem: "QA Dönem 2026" }],
  ["4", { dal: null, donem: "2025 Güz" }],
  ["6", { dal: "yeni_medya", donem: "2025 Güz" }],
  ["7", { dal: "yazilim", donem: null }],
]);

const urunler = sprintUrunleri(
  [
    { id: "1", kategori: "Web", olgunluk: "live" },
    { id: "2", kategori: "2D animasyon", olgunluk: null },
    { id: "3", kategori: "Web", olgunluk: "demo" },
    { id: "4", kategori: null, olgunluk: "demo" },
    { id: "5", kategori: "Yapay zekâ", olgunluk: "beta" },
    { id: "6", kategori: "Video", olgunluk: "discontinued" },
    { id: "7", kategori: "Web", olgunluk: "beta" },
  ],
  ek,
);

describe("sprintUrunleri", () => {
  it("yalnız gerçek dönemi ve dalı olan, sayılan aşamadaki ürünler", () => {
    expect(urunler).toEqual([
      { donem: "2025 Güz", dal: "yazilim", tur: "Web", asama: 3 },
      { donem: "2024 Güz", dal: "animasyon", tur: "2D animasyon", asama: 0 },
    ]);
  });

  it("dönemler başlangıç sırasıyla kısa adlı", () => {
    expect(donemler(urunler)).toEqual([
      { id: "D1", ad: "2024 Güz" },
      { id: "D2", ad: "2025 Güz" },
    ]);
  });
});
