import { describe, expect, it } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

import {
  erisimKaydiYaz,
  URETIM_EKRANI,
  urunDetayiErisimi,
  uretimUrunleriErisimi,
} from "./erisim";

const ZAMAN = new Date("2026-12-12T13:00:00Z");

function depo(hata = false) {
  const yazilan: ErisimKaydi[][] = [];
  return {
    yazilan,
    depo: {
      async ekleHepsi(kayitlar: readonly ErisimKaydi[]) {
        if (hata) throw new Error("veritabanı");
        yazilan.push([...kayitlar]);
      },
    },
  };
}

describe("ürün listesi erişimi", () => {
  it("yalnızca Direktörlük açar", () => {
    expect(uretimUrunleriErisimi({ kullaniciId: "u", rol: "direktor" })).toBe(
      200,
    );
    expect(uretimUrunleriErisimi({ kullaniciId: "u", rol: null })).toBe(403);
    expect(uretimUrunleriErisimi(null)).toBe(401);
  });
});

describe("ürün detayı erişimi (E4-T06)", () => {
  it("yalnızca Direktörlük açar", () => {
    expect(urunDetayiErisimi({ kullaniciId: "u", rol: "direktor" })).toBe(200);
    expect(urunDetayiErisimi({ kullaniciId: "u", rol: null })).toBe(403);
    expect(urunDetayiErisimi(null)).toBe(401);
  });
});

describe("erişim kaydı (Kural 5)", () => {
  it("gösterilen her eşleşmiş üye için bir kayıt, tek istekte", async () => {
    const { depo: d, yazilan } = depo();
    const sonuc = await erisimKaydiYaz({
      kullaniciId: "direktor-1",
      katilimcilar: ["a", "b", "a"],
      depo: d,
      zaman: ZAMAN,
    });
    expect(sonuc).toBe(true);
    expect(yazilan).toEqual([
      [
        {
          kullaniciId: "direktor-1",
          katilimciId: "a",
          ekran: URETIM_EKRANI,
          zaman: ZAMAN,
        },
        {
          kullaniciId: "direktor-1",
          katilimciId: "b",
          ekran: URETIM_EKRANI,
          zaman: ZAMAN,
        },
      ],
    ]);
  });

  it("gösterilen üye yoksa kayıt yazılmaz, ekran açılır", async () => {
    const { depo: d, yazilan } = depo();
    expect(
      await erisimKaydiYaz({
        kullaniciId: "direktor-1",
        katilimcilar: [],
        depo: d,
        zaman: ZAMAN,
      }),
    ).toBe(true);
    expect(yazilan).toEqual([]);
  });

  it("kayıt yazılamazsa false: ekran veriyi göstermez", async () => {
    const { depo: d } = depo(true);
    expect(
      await erisimKaydiYaz({
        kullaniciId: "direktor-1",
        katilimcilar: ["a"],
        depo: d,
        zaman: ZAMAN,
      }),
    ).toBe(false);
  });

  it("ekran adı EKRANLAR'daki anahtarla aynı", () => {
    expect(URETIM_EKRANI).toBe("uretim_urunleri");
  });
});
