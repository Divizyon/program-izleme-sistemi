import { describe, expect, it } from "vitest";

import type {
  EslesmeyenErisimKaydi,
  EslesmeyenErisimKaydiDeposu,
} from "@/lib/erisim-kaydi";

import { eslesmeyenKayitlarErisimi, eslesmeyenKayitlaraEris } from "./erisim";
import type { EslesmeyenKayit } from "./liste";

const ZAMAN = new Date("2026-12-08T15:00:00Z");

function sahteDepo() {
  const kayitlar: EslesmeyenErisimKaydi[] = [];
  let istek = 0;
  const depo: EslesmeyenErisimKaydiDeposu = {
    async ekleEslesmeyenler(yeni) {
      istek++;
      kayitlar.push(...yeni);
    },
  };
  return { depo, kayitlar, istekSayisi: () => istek };
}

const bozukDepo: EslesmeyenErisimKaydiDeposu = {
  async ekleEslesmeyenler() {
    throw new Error("yazılamadı");
  },
};

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const HEPSI = { kaynak: null, alan: null };

const KAYIT: EslesmeyenKayit = {
  id: 1,
  kaynak: "gunluk",
  kaynakKaydi: "r-1",
  alan: "participant",
  neden: "no_match",
  ilkGorulme: "2026-12-01T07:30:00Z",
  ozet: null,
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
      depo: sahteDepo().depo,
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
      depo: sahteDepo().depo,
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
        depo: sahteDepo().depo,
      }),
    ).toEqual({ durum: 401 });
  });

  it("veri okunamazsa boş liste ve veriVar false", async () => {
    expect(
      await eslesmeyenKayitlaraEris({
        oturum: DIREKTOR,
        suzme: HEPSI,
        veriOku: async () => null,
        depo: sahteDepo().depo,
      }),
    ).toEqual({ durum: 200, veriVar: false, satirlar: [] });
  });
});

describe("kayıt özeti ve erişim kaydı (T-17.2, PO kararı 8 Aralık)", () => {
  const KISI: EslesmeyenKayit = {
    ...KAYIT,
    id: 11,
    ozet: "Ayşe Kaya · ayse@ornek.dev",
  };
  const OZETSIZ: EslesmeyenKayit = { ...KAYIT, id: 12, ozet: null };
  const GOREV: EslesmeyenKayit = {
    ...KAYIT,
    id: 13,
    kaynak: "clickup",
    alan: "sprint",
    ozet: "Ana sayfa tasarımı",
    ilkGorulme: "2026-12-02T07:30:00Z",
  };

  it("kişi bilgisi gösterilen satırlar için tek istekle kayıt yazılıyor", async () => {
    const { depo, kayitlar, istekSayisi } = sahteDepo();
    const sonuc = await eslesmeyenKayitlaraEris({
      oturum: DIREKTOR,
      suzme: HEPSI,
      veriOku: async () => [KISI, OZETSIZ, GOREV],
      depo,
      simdi: () => ZAMAN,
    });

    expect(sonuc.durum).toBe(200);
    expect(istekSayisi()).toBe(1);
    expect(kayitlar).toEqual([
      {
        kullaniciId: "kullanici-1",
        eslesmeyenKayitId: 11,
        ekran: "eslesmeyen_kayitlar",
        zaman: ZAMAN,
      },
    ]);
    expect(sonuc.durum === 200 && sonuc.satirlar.map((s) => s.ozet)).toEqual([
      "Ana sayfa tasarımı",
      "Ayşe Kaya · ayse@ornek.dev",
      "—",
    ]);
  });

  it("süzmeyle ekranda görünmeyen satır için kayıt yazılmıyor", async () => {
    const { depo, istekSayisi } = sahteDepo();
    await eslesmeyenKayitlaraEris({
      oturum: DIREKTOR,
      suzme: { kaynak: "clickup", alan: null },
      veriOku: async () => [KISI, GOREV],
      depo,
    });
    expect(istekSayisi()).toBe(0);
  });

  it("kayıt yazılamazsa liste gösterilmiyor (503)", async () => {
    expect(
      await eslesmeyenKayitlaraEris({
        oturum: DIREKTOR,
        suzme: HEPSI,
        veriOku: async () => [KISI],
        depo: bozukDepo,
      }),
    ).toEqual({ durum: 503 });
  });

  it("rolü olmayan için kayıt yazılmıyor", async () => {
    const { depo, istekSayisi } = sahteDepo();
    await eslesmeyenKayitlaraEris({
      oturum: { kullaniciId: "k-2", rol: null },
      suzme: HEPSI,
      veriOku: async () => [KISI],
      depo,
    });
    expect(istekSayisi()).toBe(0);
  });
});
