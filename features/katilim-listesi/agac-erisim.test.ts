import { describe, expect, it } from "vitest";

import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";

import { katilimcilarAgaciniKur } from "./agac-erisim";
import type { ListeGirdisi, ListeVerisi } from "./liste";

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };

const kisi = (id: string, ad: string, ekip: string, aktif = true) => ({
  id,
  ad,
  rol: "Üye",
  ekip,
  baslangic: "2026-12-01",
  aktif,
});

const VERI: ListeGirdisi = {
  katilimcilar: [
    kisi("a", "Ayşe Kaya", "Ekip 1"),
    kisi("b", "Burak Er", "Ekip 2"),
    kisi("c", "Cem Ak", "Ekip 1", false),
  ],
  programGunleri: ["2026-12-01", "2026-12-02"],
  etkinlikler: [
    { id: "e1", gun: "2026-12-01", senkronBasarili: true },
    { id: "e2", gun: "2026-12-02", senkronBasarili: true },
  ],
  kayitlar: [
    { katilimciId: "a", etkinlikId: "e1", durum: "attended" },
    { katilimciId: "a", etkinlikId: "e2", durum: "absent" },
    { katilimciId: "b", etkinlikId: "e1", durum: "absent" },
    { katilimciId: "b", etkinlikId: "e2", durum: "absent" },
  ],
  bugun: "2026-12-06",
};

function depo(hata = false) {
  const yazilan: ErisimKaydi[] = [];
  const d: TopluErisimKaydiDeposu = {
    async ekleHepsi(kayitlar) {
      if (hata) throw new Error("yazılamadı");
      yazilan.push(...kayitlar);
    },
  };
  return { d, yazilan };
}

const tamam = (girdi: ListeGirdisi = VERI): ListeVerisi => ({
  durum: "tamam",
  girdi,
});

describe("katılımcılar ekranına erişim (196)", () => {
  it("oturum yoksa 401, rolü olmayan 403; veri okunmaz, kayıt yazılmaz", async () => {
    for (const [oturum, durum] of [
      [null, 401],
      [{ kullaniciId: "x", rol: null }, 403],
    ] as const) {
      let okundu = false;
      const { d, yazilan } = depo();
      const sonuc = await katilimcilarAgaciniKur({
        oturum,
        parametreler: {},
        veriOku: async () => {
          okundu = true;
          return tamam();
        },
        depo: d,
      });
      expect(sonuc).toEqual({ durum });
      expect(okundu).toBe(false);
      expect(yazilan).toEqual([]);
    }
  });

  it("ağaçta görünen her aktif katılımcı için erişim kaydı yazılır", async () => {
    const { d, yazilan } = depo();
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: {},
      veriOku: async () => tamam(),
      depo: d,
    });
    expect(sonuc.durum).toBe(200);
    expect(yazilan.map((k) => k.katilimciId).sort()).toEqual(["a", "b"]);
    expect(yazilan.every((k) => k.ekran === "katilimci_listesi")).toBe(true);
  });

  it("ekip filtresi görünen kişileri ve kayıtları daraltır", async () => {
    const { d, yazilan } = depo();
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: { ekip: "Ekip 2" },
      veriOku: async () => tamam(),
      depo: d,
    });
    if (sonuc.durum !== 200) throw new Error("beklenmeyen");
    expect(sonuc.agac.ekipler.map((e) => e.ad)).toEqual(["Ekip 2"]);
    expect(yazilan.map((k) => k.katilimciId)).toEqual(["b"]);
    expect(sonuc.secenekler).toEqual([
      { ad: "Ekip 1", kisiSayisi: 1 },
      { ad: "Ekip 2", kisiSayisi: 1 },
    ]);
  });

  it("'Yalnızca kritik' kişileri çıkarmaz (soluklaştırma istemcide); eşik adresten gelir", async () => {
    const { d, yazilan } = depo();
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: { devam: "kritik", esik: "70" },
      veriOku: async () => tamam(),
      depo: d,
    });
    if (sonuc.durum !== 200) throw new Error("beklenmeyen");
    expect(sonuc.esik).toBe(70);
    expect(sonuc.filtre.devamFiltresi).toBe(true);
    // İkisi de görünür; biri kritik değil bile olsa ağaçta kalır.
    expect(sonuc.agac.kisiSayisi).toBe(2);
    expect(yazilan).toHaveLength(2);
  });

  it("varsayılan eşik %60; geçersiz eşik varsayılana düşer", async () => {
    const { d } = depo();
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: { esik: "99" },
      veriOku: async () => tamam(),
      depo: d,
    });
    if (sonuc.durum !== 200) throw new Error("beklenmeyen");
    expect(sonuc.esik).toBe(60);
  });

  it("erişim kaydı yazılamazsa ekran gösterilmez (503)", async () => {
    const { d } = depo(true);
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: {},
      veriOku: async () => tamam(),
      depo: d,
    });
    expect(sonuc).toEqual({ durum: 503 });
  });

  it("veri yoksa ağaç boş, kayıt yazılmaz; program yoksa boş durum", async () => {
    const { d, yazilan } = depo();
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: {},
      veriOku: async () => ({ durum: "program_yok" }),
      depo: d,
    });
    if (sonuc.durum !== 200) throw new Error("beklenmeyen");
    expect(sonuc.bosSonuc).toBe("program_gunu_yok");
    expect(sonuc.agac.ekipSayisi).toBe(0);
    expect(yazilan).toEqual([]);
  });

  it("okuma hatasında 200 döner ve hata durumu ekrana taşınır; kayıt yazılmaz", async () => {
    const { d, yazilan } = depo();
    const sonuc = await katilimcilarAgaciniKur({
      oturum: DIREKTOR,
      parametreler: {},
      veriOku: async () => ({ durum: "hata" }),
      depo: d,
    });
    if (sonuc.durum !== 200) throw new Error("beklenmeyen");
    expect(sonuc.veriDurumu).toBe("hata");
    expect(yazilan).toEqual([]);
  });
});
