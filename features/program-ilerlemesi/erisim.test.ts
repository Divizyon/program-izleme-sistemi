import { describe, expect, it } from "vitest";

import { programIlerlemesiErisimi } from "./erisim";

const KULLANICI = "00000000-0000-4000-8000-000000000001";

describe("Program İlerlemesi erişimi (T-21.0 matrisi)", () => {
  it("Direktörlük sayfayı açıyor", () => {
    expect(
      programIlerlemesiErisimi({ kullaniciId: KULLANICI, rol: "direktor" }),
    ).toBe(200);
  });

  it("rolü olmayan hesap 403 alıyor", () => {
    expect(
      programIlerlemesiErisimi({ kullaniciId: KULLANICI, rol: null }),
    ).toBe(403);
  });

  it("oturum yoksa 401", () => {
    expect(programIlerlemesiErisimi(null)).toBe(401);
  });
});
