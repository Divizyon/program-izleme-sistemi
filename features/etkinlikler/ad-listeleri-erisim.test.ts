import { describe, expect, it, vi } from "vitest";

import type {
  EtkinlikErisimKaydi,
  EtkinlikErisimKaydiDeposu,
} from "@/lib/erisim-kaydi";

import { AD_LISTESI_EKRANI, adListesiniAc } from "./ad-listeleri-erisim";

const ZAMAN = new Date("2026-12-12T12:00:00Z");
const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };

function sahteDepo() {
  const kayitlar: EtkinlikErisimKaydi[] = [];
  const depo: EtkinlikErisimKaydiDeposu = {
    async ekleEtkinlik(k) {
      kayitlar.push(k);
    },
  };
  return { depo, kayitlar };
}

const bozukDepo: EtkinlikErisimKaydiDeposu = {
  async ekleEtkinlik() {
    throw new Error("yazılamadı");
  },
};

describe("adListesiniAc", () => {
  it("Direktörlük listeyi açar; kim, ne zaman, hangi etkinlik tek satır yazılır", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await adListesiniAc({
      oturum: DIREKTOR,
      etkinlikId: "42",
      veriOku: async () => ["liste"],
      depo,
      simdi: () => ZAMAN,
    });
    expect(sonuc).toEqual({ durum: 200, veri: ["liste"] });
    expect(kayitlar).toEqual([
      {
        kullaniciId: "kullanici-1",
        etkinlikId: "42",
        ekran: AD_LISTESI_EKRANI,
        zaman: ZAMAN,
      },
    ]);
    expect(AD_LISTESI_EKRANI).toBe("etkinlik_detayi");
  });

  it("satır kişiden bağımsızdır: listede kaç kişi olursa olsun açılış başına tek satır", async () => {
    const { depo, kayitlar } = sahteDepo();
    await adListesiniAc({
      oturum: DIREKTOR,
      etkinlikId: "42",
      veriOku: async () => Array.from({ length: 200 }, (_, i) => `kisi-${i}`),
      depo,
    });
    expect(kayitlar).toHaveLength(1);
  });

  it("boş listenin açılışı da kayda geçer", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await adListesiniAc({
      oturum: DIREKTOR,
      etkinlikId: "42",
      veriOku: async () => [],
      depo,
    });
    expect(sonuc).toEqual({ durum: 200, veri: [] });
    expect(kayitlar).toHaveLength(1);
  });

  it("her açılış ayrı bir kayıt yazar", async () => {
    const { depo, kayitlar } = sahteDepo();
    for (let i = 0; i < 2; i++) {
      await adListesiniAc({
        oturum: DIREKTOR,
        etkinlikId: "42",
        veriOku: async () => null,
        depo,
      });
    }
    expect(kayitlar).toHaveLength(2);
  });

  it("kayıt yazılamazsa liste açılmaz (503) ve veri döndürülmez", async () => {
    const sonuc = await adListesiniAc({
      oturum: DIREKTOR,
      etkinlikId: "42",
      veriOku: async () => ["liste"],
      depo: bozukDepo,
    });
    expect(sonuc).toEqual({ durum: 503 });
  });

  it("oturum yoksa 401: veri okunmaz, kayıt yazılmaz", async () => {
    const { depo, kayitlar } = sahteDepo();
    const veriOku = vi.fn(async () => ["liste"]);
    const sonuc = await adListesiniAc({
      oturum: null,
      etkinlikId: "42",
      veriOku,
      depo,
    });
    expect(sonuc).toEqual({ durum: 401 });
    expect(veriOku).not.toHaveBeenCalled();
    expect(kayitlar).toHaveLength(0);
  });

  it("rolü olmayan kullanıcıya 403: veri okunmaz, kayıt yazılmaz", async () => {
    const { depo, kayitlar } = sahteDepo();
    const veriOku = vi.fn(async () => ["liste"]);
    const sonuc = await adListesiniAc({
      oturum: { kullaniciId: "kullanici-2", rol: null },
      etkinlikId: "42",
      veriOku,
      depo,
    });
    expect(sonuc).toEqual({ durum: 403 });
    expect(veriOku).not.toHaveBeenCalled();
    expect(kayitlar).toHaveLength(0);
  });
});
