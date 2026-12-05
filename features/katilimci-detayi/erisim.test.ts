import { describe, expect, it } from "vitest";

import { katilimciDetayiErisimi } from "./erisim";

describe("katilimciDetayiErisimi", () => {
  it("Direktörlük katılımcı detayını görür", () => {
    expect(
      katilimciDetayiErisimi({ kullaniciId: "k-1", rol: "direktor" }),
    ).toBe(200);
  });

  it("rolü olmayan hesap 403 alır", () => {
    expect(katilimciDetayiErisimi({ kullaniciId: "k-1", rol: null })).toBe(403);
  });

  it("oturum yoksa 401", () => {
    expect(katilimciDetayiErisimi(null)).toBe(401);
  });
});
