import { describe, expect, it } from "vitest";

import { EKRANLAR, ekraniGorebilir } from "@/lib/yetki";

import { direktorlukOzetiErisimi } from "./erisim";

const KULLANICI = "00000000-0000-4000-8000-000000000001";

describe("Direktörlük özeti erişimi (IZL-US8.1.1, AC-1 ve AC-2)", () => {
  it("Direktörlük rolüyle giriş yapan ekranı açıyor", () => {
    expect(
      direktorlukOzetiErisimi({ kullaniciId: KULLANICI, rol: "direktor" }),
    ).toBe(200);
  });

  it("rolü olmayan hesap 403 alıyor", () => {
    expect(direktorlukOzetiErisimi({ kullaniciId: KULLANICI, rol: null })).toBe(
      403,
    );
  });

  it("oturumu olmayan istek 401 alıyor", () => {
    expect(direktorlukOzetiErisimi(null)).toBe(401);
  });

  it("ekran toplu veri gösterir ve US-23'ün toplu katılım ekranından ayrıdır", () => {
    expect(EKRANLAR.ozet.veri).toBe("toplu");
    expect(EKRANLAR.ozet.adres).toBe("/"); // açılış panosu (20 Ara)
    expect(EKRANLAR.ozet.adres).not.toBe(EKRANLAR.direktorluk_ozeti.adres);
    expect(ekraniGorebilir("direktor", "ozet")).toBe(true);
    expect(ekraniGorebilir(null, "ozet")).toBe(false);
  });
});
