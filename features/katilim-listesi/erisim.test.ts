import { describe, expect, it } from "vitest";

import { katilimciListesiErisimi, oturumuOku } from "./erisim";

describe("katılımcı devam listesi erişimi (T-21.0 matrisi)", () => {
  it("Direktörlük listeyi açıyor", () => {
    expect(katilimciListesiErisimi({ rol: "direktor" })).toBe(200);
  });

  it("rolü olmayan hesap 403 alıyor", () => {
    expect(katilimciListesiErisimi({ rol: null })).toBe(403);
  });

  it("oturum yoksa 401", () => {
    expect(katilimciListesiErisimi(null)).toBe(401);
  });

  it("oturum altyapısı gelene kadar liste kimseye açılmıyor", async () => {
    expect(katilimciListesiErisimi(await oturumuOku())).toBe(401);
  });
});
