import { describe, expect, it } from "vitest";

import { esikEkraniErisimi } from "./erisim";

describe("esikEkraniErisimi", () => {
  it("Direktörlük açar", () => {
    expect(esikEkraniErisimi({ kullaniciId: "k", rol: "direktor" })).toBe(200);
  });

  it("rolü olmayan hesap 403, oturumsuz istek 401 alır", () => {
    expect(esikEkraniErisimi({ kullaniciId: "k", rol: null })).toBe(403);
    expect(esikEkraniErisimi(null)).toBe(401);
  });
});
