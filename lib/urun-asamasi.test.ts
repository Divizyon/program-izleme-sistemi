import { describe, expect, it } from "vitest";

import { URUN_ASAMALARI, urunAsamasi } from "./urun-asamasi";

describe("urunAsamasi (Selçuk, 20 Ara)", () => {
  it("boş → Fikir, demo → Prototip, beta → MVP, live → Yayında", () => {
    expect(
      [null, "demo", "beta", "live"].map((o) => urunAsamasi(o as never)),
    ).toEqual([0, 1, 2, 3]);
    expect(URUN_ASAMALARI).toEqual(["Fikir", "Prototip", "MVP", "Yayında"]);
  });

  it("durdurulan ürün sayılmaz", () => {
    expect(urunAsamasi("discontinued")).toBeNull();
  });
});
