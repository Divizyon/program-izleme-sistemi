import { describe, expect, it } from "vitest";

import { programRaporuErisimi, raporlarErisimi } from "./erisim";

describe.each([
  ["Raporlar", raporlarErisimi],
  ["Program Raporu", programRaporuErisimi],
])("%s erişimi", (_, erisimi) => {
  it("Direktörlük açar", () => {
    expect(erisimi({ kullaniciId: "k1", rol: "direktor" })).toBe(200);
  });

  it("rolü olmayan hesap 403, oturumu olmayan 401", () => {
    expect(erisimi({ kullaniciId: "k2", rol: null })).toBe(403);
    expect(erisimi(null)).toBe(401);
  });
});
