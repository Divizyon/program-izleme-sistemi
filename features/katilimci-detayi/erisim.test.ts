import { describe, expect, it } from "vitest";

import { erisimKaydiDeposu } from "./erisim-kaydi";
import { katilimciDetayiErisimi, oturumuOku } from "./erisim";

describe("katilimciDetayiErisimi", () => {
  it("program ekibi katılımcı detayını görür", () => {
    expect(katilimciDetayiErisimi({ rol: "program_ekibi" })).toBe(200);
  });

  it.each(["direktorluk", "mentor", null] as const)(
    "%s rolü 403 alır",
    (rol) => {
      expect(katilimciDetayiErisimi({ rol })).toBe(403);
    },
  );

  it("oturum yoksa 401", () => {
    expect(katilimciDetayiErisimi(null)).toBe(401);
  });

  it("oturum altyapısı gelene kadar ekran kimseye açılmaz", async () => {
    expect(katilimciDetayiErisimi(await oturumuOku())).toBe(401);
  });
});

describe("erisimKaydiDeposu", () => {
  it("tablo gelene kadar kayıt yazamaz ve hata verir", async () => {
    await expect(
      erisimKaydiDeposu.ekle({
        kullaniciId: "k1",
        katilimciId: "p1",
        ekran: "katilimci_detayi",
        zaman: new Date(),
      }),
    ).rejects.toThrow();
  });
});
