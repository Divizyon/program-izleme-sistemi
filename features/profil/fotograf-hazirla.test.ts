import { describe, expect, it } from "vitest";

import { EN_UZUN_KENAR, olcekliBoyut } from "./fotograf-hazirla";

describe("olcekliBoyut", () => {
  it("uzun kenarı sınıra indirir, oranı korur", () => {
    expect(olcekliBoyut(2048, 1024)).toEqual({
      genislik: EN_UZUN_KENAR,
      yukseklik: 256,
    });
    expect(olcekliBoyut(1000, 4000)).toEqual({ genislik: 128, yukseklik: 512 });
  });

  it("küçük resmi büyütmez", () => {
    expect(olcekliBoyut(200, 100)).toEqual({ genislik: 200, yukseklik: 100 });
  });

  it("çok ince resimde kenar 0 olmaz", () => {
    expect(olcekliBoyut(10000, 1)).toEqual({ genislik: 512, yukseklik: 1 });
  });
});
