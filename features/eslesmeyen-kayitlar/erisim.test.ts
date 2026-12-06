import { describe, expect, it } from "vitest";

import { eslesmeyenKayitlarErisimi, eslesmeyenKayitlaraEris } from "./erisim";
import type { EslesmeyenKayit } from "./liste";

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const HEPSI = { kaynak: null, alan: null };

const KAYIT: EslesmeyenKayit = {
  id: 1,
  kaynak: "gunluk",
  kaynakKaydi: "r-1",
  ozet: "Özet",
  alan: "participant",
  neden: "no_match",
  ilkGorulme: "2026-12-01T07:30:00Z",
};

describe("eslesmeyenKayitlarErisimi", () => {
  it("Direktörlük açıyor", () => {
    expect(eslesmeyenKayitlarErisimi(DIREKTOR)).toBe(200);
  });

  it("rolü olmayan hesap 403, oturum yoksa 401", () => {
    expect(eslesmeyenKayitlarErisimi({ kullaniciId: "k-2", rol: null })).toBe(
      403,
    );
    expect(eslesmeyenKayitlarErisimi(null)).toBe(401);
  });
});

describe("eslesmeyenKayitlaraEris", () => {
  it("Direktörlük süzülmüş satırları görüyor", async () => {
    const sonuc = await eslesmeyenKayitlaraEris({
      oturum: DIREKTOR,
      suzme: HEPSI,
      veriOku: async () => [KAYIT],
    });
    expect(sonuc).toMatchObject({ durum: 200, veriVar: true });
    expect(sonuc.durum === 200 && sonuc.satirlar.map((s) => s.id)).toEqual([1]);
  });

  it("rolü olmayan veri okumuyor", async () => {
    let okundu = false;
    const sonuc = await eslesmeyenKayitlaraEris({
      oturum: { kullaniciId: "k-2", rol: null },
      suzme: HEPSI,
      veriOku: async () => {
        okundu = true;
        return [KAYIT];
      },
    });
    expect(sonuc).toEqual({ durum: 403 });
    expect(okundu).toBe(false);
  });

  it("oturum yoksa 401", async () => {
    expect(
      await eslesmeyenKayitlaraEris({
        oturum: null,
        suzme: HEPSI,
        veriOku: async () => [KAYIT],
      }),
    ).toEqual({ durum: 401 });
  });

  it("veri okunamazsa boş liste ve veriVar false", async () => {
    expect(
      await eslesmeyenKayitlaraEris({
        oturum: DIREKTOR,
        suzme: HEPSI,
        veriOku: async () => null,
      }),
    ).toEqual({ durum: 200, veriVar: false, satirlar: [] });
  });
});
