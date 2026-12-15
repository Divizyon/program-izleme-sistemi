import { describe, expect, it } from "vitest";

import { EKRANLAR, ekraniGorebilir } from "@/lib/yetki";

import { erisimKayitlariErisimi } from "./erisim";

const KULLANICI = "00000000-0000-4000-8000-000000000001";

describe("Erişim kayıtları erişimi (US-5.5.3, tüm Direktörlük görür)", () => {
  it("Direktörlük kullanıcısı ekranı açıyor", () => {
    expect(
      erisimKayitlariErisimi({ kullaniciId: KULLANICI, rol: "direktor" }),
    ).toBe(200);
  });

  it("rolü olmayan hesap 403 alıyor", () => {
    expect(erisimKayitlariErisimi({ kullaniciId: KULLANICI, rol: null })).toBe(
      403,
    );
  });

  it("oturumu olmayan istek 401 alıyor", () => {
    expect(erisimKayitlariErisimi(null)).toBe(401);
  });

  it("ekran bireysel veri sayılır ve menüde yalnızca Direktörlük görür", () => {
    expect(EKRANLAR.erisim_kayitlari.veri).toBe("bireysel");
    expect(ekraniGorebilir("direktor", "erisim_kayitlari")).toBe(true);
    expect(ekraniGorebilir(null, "erisim_kayitlari")).toBe(false);
  });
});
