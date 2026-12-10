import { describe, expect, it } from "vitest";

import { kritikEsikErisimi } from "./erisim";

describe("kritikEsikErisimi", () => {
  it("Direktörlük açar", () => {
    expect(kritikEsikErisimi({ kullaniciId: "k", rol: "direktor" })).toBe(200);
  });

  it("rolü olmayan hesap 403, oturumsuz istek 401 alır", () => {
    expect(kritikEsikErisimi({ kullaniciId: "k", rol: null })).toBe(403);
    expect(kritikEsikErisimi(null)).toBe(401);
  });
});
