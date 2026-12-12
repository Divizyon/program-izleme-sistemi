import { describe, expect, it } from "vitest";

import { urunHedefiErisimi } from "./erisim";

describe("urunHedefiErisimi", () => {
  it("Direktörlük açar", () => {
    expect(urunHedefiErisimi({ kullaniciId: "k", rol: "direktor" })).toBe(200);
  });

  it("rolü olmayan hesap 403, oturumsuz istek 401 alır", () => {
    expect(urunHedefiErisimi({ kullaniciId: "k", rol: null })).toBe(403);
    expect(urunHedefiErisimi(null)).toBe(401);
  });
});
