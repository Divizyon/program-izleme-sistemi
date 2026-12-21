import { describe, expect, it } from "vitest";

import { gunlukAktiflikErisimi } from "./erisim";

const KULLANICI = "00000000-0000-4000-8000-000000000001";

describe("Günlük aktifliği erişimi (T-21.0 matrisi)", () => {
  it("Direktörlük ekranı açıyor", () => {
    expect(
      gunlukAktiflikErisimi({ kullaniciId: KULLANICI, rol: "direktor" }),
    ).toBe(200);
  });

  it("rolü olmayan hesap 403 alıyor", () => {
    expect(gunlukAktiflikErisimi({ kullaniciId: KULLANICI, rol: null })).toBe(
      403,
    );
  });

  it("oturum yoksa 401", () => {
    expect(gunlukAktiflikErisimi(null)).toBe(401);
  });
});
