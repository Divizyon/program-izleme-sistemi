import { describe, expect, it, vi } from "vitest";

import type { UyariKonusu } from "@/lib/uyari";

import { konuKartiniGetir } from "./konu-karti";

const DIREKTOR = { kullaniciId: "k1", rol: "direktor" as const };

function kur(konu: UyariKonusu | "yetkisiz" | null) {
  return {
    konuOku: vi.fn(async () => konu),
    ekipKarti: vi.fn(async () => ({ durum: 503 as const })),
    kisiKarti: vi.fn(async () => ({ durum: 503 as const })),
  };
}

describe("konuKartiniGetir", () => {
  it("oturum ya da rol yoksa hiçbir şey okumaz", async () => {
    const b = kur({ tur: "ekip", id: "3" });
    expect(
      await konuKartiniGetir({ oturum: null, uyariId: "5", ...b }),
    ).toEqual({ durum: 401 });
    expect(
      await konuKartiniGetir({
        oturum: { kullaniciId: "k1", rol: null },
        uyariId: "5",
        ...b,
      }),
    ).toEqual({ durum: 403 });
    expect(b.konuOku).not.toHaveBeenCalled();
  });

  it("izin yoksa 403; kart okunmaz", async () => {
    const b = kur("yetkisiz");
    expect(
      await konuKartiniGetir({ oturum: DIREKTOR, uyariId: "5", ...b }),
    ).toEqual({ durum: 403 });
    expect(b.kisiKarti).not.toHaveBeenCalled();
  });

  it("ekip uyarısı ekibi, katılımcı uyarısı kişiyi okur", async () => {
    const ekip = kur({ tur: "ekip", id: "3" });
    await konuKartiniGetir({ oturum: DIREKTOR, uyariId: "5", ...ekip });
    expect(ekip.ekipKarti).toHaveBeenCalledWith("3");
    expect(ekip.kisiKarti).not.toHaveBeenCalled();

    const kisi = kur({ tur: "katilimci", id: "u1" });
    await konuKartiniGetir({ oturum: DIREKTOR, uyariId: "6", ...kisi });
    expect(kisi.kisiKarti).toHaveBeenCalledWith("u1");
    expect(kisi.ekipKarti).not.toHaveBeenCalled();
  });

  it("bozuk kimlik, kapanmış uyarı ve başka konu türü 404", async () => {
    const b = kur(null);
    for (const uyariId of ["5x", "-1", ""])
      expect(
        await konuKartiniGetir({ oturum: DIREKTOR, uyariId, ...b }),
      ).toEqual({ durum: 404 });
    expect(b.konuOku).not.toHaveBeenCalled();
    expect(
      await konuKartiniGetir({ oturum: DIREKTOR, uyariId: "5", ...b }),
    ).toEqual({ durum: 404 });
    expect(
      await konuKartiniGetir({
        oturum: DIREKTOR,
        uyariId: "5",
        ...kur({ tur: "etkinlik", id: "9" }),
      }),
    ).toEqual({ durum: 404 });
  });
});
