import { describe, expect, it } from "vitest";

import { raporlarErisimi } from "./erisim";

describe("Raporlar erişimi", () => {
  it("Direktörlük açar", () => {
    expect(raporlarErisimi({ kullaniciId: "k1", rol: "direktor" })).toBe(200);
  });

  it("rolü olmayan hesap 403, oturumu olmayan 401", () => {
    expect(raporlarErisimi({ kullaniciId: "k2", rol: null })).toBe(403);
    expect(raporlarErisimi(null)).toBe(401);
  });
});
