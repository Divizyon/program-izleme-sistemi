import { describe, expect, it } from "vitest";

import { katilimciListesiErisimi } from "./erisim";

describe("katılımcı devam listesi erişimi (T-21.0 matrisi)", () => {
  it("yalnızca program ekibi açıyor", () => {
    expect(katilimciListesiErisimi({ rol: "program_ekibi" })).toBe(200);
  });

  it("Direktörlük bireysel liste için 403 alıyor", () => {
    expect(katilimciListesiErisimi({ rol: "direktorluk" })).toBe(403);
  });

  it("mentor ve rolü olmayan kullanıcı 403 alıyor", () => {
    expect(katilimciListesiErisimi({ rol: "mentor" })).toBe(403);
    expect(katilimciListesiErisimi({ rol: null })).toBe(403);
  });

  it("oturum yoksa 401", () => {
    expect(katilimciListesiErisimi(null)).toBe(401);
  });
});
