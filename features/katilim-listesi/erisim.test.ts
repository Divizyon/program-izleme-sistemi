import { describe, expect, it } from "vitest";

import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";

import {
  katilimciListesiErisimi,
  katilimciListesineEris,
  type ListeErisimGirdisi,
} from "./erisim";
import type { ListeGirdisi } from "./liste";

const ZAMAN = new Date("2026-12-06T09:00:00Z");
const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };

const VERI: ListeGirdisi = {
  katilimcilar: [
    { id: "a", ad: "Ayşe Kaya", rol: "Üye", ekip: "Ekip 1", aktif: true },
    { id: "b", ad: "Burak Er", rol: "Üye", ekip: "Ekip 2", aktif: true },
    { id: "c", ad: "Cem Ak", rol: "Üye", ekip: "Ekip 1", aktif: false },
  ],
  programGunleri: ["2026-12-01", "2026-12-02"],
  basariliSenkronGunleri: new Set(["2026-12-01", "2026-12-02"]),
  // a ve b 1 Aralık'ta katıldı, 2 Aralık'ta katılmadı. Kaydı hiç olmayan
  // seçimde tablo yerine mesaj çıktığı için (T-39.1) iki güne de kayıt var.
  kayitlar: [
    { katilimciId: "a", gun: "2026-12-01", durum: "attended" },
    { katilimciId: "b", gun: "2026-12-01", durum: "attended" },
    { katilimciId: "a", gun: "2026-12-02", durum: "absent" },
    { katilimciId: "b", gun: "2026-12-02", durum: "absent" },
  ],
  bugun: "2026-12-06",
  sprintler: [],
};

function sahteDepo() {
  const kayitlar: ErisimKaydi[] = [];
  let istek = 0;
  const depo: TopluErisimKaydiDeposu = {
    async ekleHepsi(yeni) {
      istek++;
      kayitlar.push(...yeni);
    },
  };
  return { depo, kayitlar, istekSayisi: () => istek };
}

const bozukDepo: TopluErisimKaydiDeposu = {
  async ekleHepsi() {
    throw new Error("yazılamadı");
  },
};

function girdi(ek: Partial<ListeErisimGirdisi>): ListeErisimGirdisi {
  return {
    oturum: DIREKTOR,
    parametreler: {},
    veriOku: async () => VERI,
    depo: sahteDepo().depo,
    simdi: () => ZAMAN,
    ...ek,
  };
}

describe("katılımcı devam listesi erişimi (T-21.0 matrisi)", () => {
  it("Direktörlük listeyi açıyor", () => {
    expect(katilimciListesiErisimi(DIREKTOR)).toBe(200);
  });

  it("rolü olmayan hesap 403 alıyor", () => {
    expect(katilimciListesiErisimi({ kullaniciId: "k-2", rol: null })).toBe(
      403,
    );
  });

  it("oturum yoksa 401", () => {
    expect(katilimciListesiErisimi(null)).toBe(401);
  });
});

describe("katilimciListesineEris (T-21.1)", () => {
  it("listede görünen her katılımcı için erişim kaydı tek istekle yazılıyor", async () => {
    const { depo, kayitlar, istekSayisi } = sahteDepo();
    const sonuc = await katilimciListesineEris(girdi({ depo }));

    expect(sonuc.durum).toBe(200);
    expect(istekSayisi()).toBe(1);
    expect(kayitlar).toEqual([
      {
        kullaniciId: "kullanici-1",
        katilimciId: "a",
        ekran: "katilimci_listesi",
        zaman: ZAMAN,
      },
      {
        kullaniciId: "kullanici-1",
        katilimciId: "b",
        ekran: "katilimci_listesi",
        zaman: ZAMAN,
      },
    ]);
  });

  it("ekip seçilince yalnızca o ekipte görünenler kaydediliyor", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({ depo, parametreler: { ekip: "Ekip 2" } }),
    );

    expect(sonuc).toMatchObject({
      durum: 200,
      filtre: { ekipler: ["Ekip 2"] },
    });
    expect(kayitlar.map((k) => k.katilimciId)).toEqual(["b"]);
  });

  it("iki ekip seçilince ikisinin katılımcıları gösterilip kaydediliyor", async () => {
    const veri: ListeGirdisi = {
      ...VERI,
      katilimcilar: [
        ...VERI.katilimcilar,
        { id: "d", ad: "Deniz Tan", rol: "Üye", ekip: "Ekip 3", aktif: true },
      ],
    };
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({
        depo,
        veriOku: async () => veri,
        parametreler: { ekip: ["Ekip 3", "Ekip 1"] },
      }),
    );

    expect(sonuc).toMatchObject({
      durum: 200,
      secenekler: ["Ekip 1", "Ekip 2", "Ekip 3"],
      filtre: { ekipler: ["Ekip 1", "Ekip 3"] },
    });
    expect(sonuc.durum === 200 && sonuc.satirlar.map((s) => s.id)).toEqual([
      "a",
      "d",
    ]);
    expect(kayitlar.map((k) => k.katilimciId)).toEqual(["a", "d"]);
  });

  it("bütün ekipler seçilince Tümü sayılıyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ parametreler: { ekip: ["Ekip 1", "Ekip 2"] } }),
    );
    expect(sonuc).toMatchObject({ durum: 200, filtre: { ekipler: [] } });
  });

  it("kayıt yazılamazsa liste gösterilmiyor (503)", async () => {
    expect(await katilimciListesineEris(girdi({ depo: bozukDepo }))).toEqual({
      durum: 503,
    });
  });

  it("rolü olmayan veri okumuyor, kayıt da yazılmıyor", async () => {
    const { depo, kayitlar } = sahteDepo();
    let okundu = false;
    const sonuc = await katilimciListesineEris(
      girdi({
        oturum: { kullaniciId: "k-2", rol: null },
        depo,
        veriOku: async () => {
          okundu = true;
          return VERI;
        },
      }),
    );

    expect(sonuc).toEqual({ durum: 403 });
    expect(okundu).toBe(false);
    expect(kayitlar).toEqual([]);
  });

  it("oturum yoksa 401", async () => {
    expect(await katilimciListesineEris(girdi({ oturum: null }))).toEqual({
      durum: 401,
    });
  });

  it("veri yoksa boş liste dönüyor ve kayıt yazılmıyor", async () => {
    const { depo, kayitlar, istekSayisi } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({ depo, veriOku: async () => null }),
    );

    expect(sonuc).toEqual({
      durum: 200,
      veriVar: false,
      secenekler: [],
      filtre: {
        ekipler: [],
        tarih: { tur: "tum-program" },
        devamFiltresi: false,
        siralama: null,
      },
      sinir: null,
      bosSonuc: null,
      // Veri yokken de kısayollar çalışır: bugün saatten, aktif sprint yok.
      kisayol: { bugun: "2026-12-06", aktifSprint: null, sinir: null },
      satirlar: [],
    });
    expect(kayitlar).toEqual([]);
    expect(istekSayisi()).toBe(0);
  });
});

describe("tarih aralığı (T-36.1)", () => {
  it("program sınırı seçiciye veriliyor", async () => {
    const sonuc = await katilimciListesineEris(girdi({}));
    expect(sonuc).toMatchObject({
      sinir: { ilk: "2026-12-01", son: "2026-12-02" },
    });
  });

  it("aralıkta oranlar yalnızca aralığın program günleriyle hesaplanıyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ parametreler: { baslangic: "2026-12-02", bitis: "2026-12-02" } }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.filtre.tarih).toEqual({
      tur: "aralik",
      baslangic: "2026-12-02",
      bitis: "2026-12-02",
    });
    // Aralıktaki tek program günü (2 Aralık) Katılmadı.
    for (const s of sonuc.satirlar) {
      expect(s).toMatchObject({
        katildigiGun: 0,
        devamsizGun: 1,
        sayilanGun: 1,
      });
    }
  });

  it("program dışına taşan aralık Tüm Program'a düşüyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ parametreler: { baslangic: "2026-11-30", bitis: "2026-12-02" } }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.filtre.tarih).toEqual({ tur: "tum-program" });
    expect(sonuc.satirlar[0]).toMatchObject({ sayilanGun: 2 });
  });
});

describe("boş ve eşleşmeyen filtre sonuçları (T-39.1)", () => {
  // 3 Aralık program günü değil.
  const BOSLUKLU: ListeGirdisi = {
    ...VERI,
    programGunleri: ["2026-12-01", "2026-12-02", "2026-12-04"],
  };

  it("aralıkta program günü yoksa ilk mesaj; satır ve erişim kaydı yok (AC-39.1)", async () => {
    const { depo, istekSayisi } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({
        depo,
        veriOku: async () => BOSLUKLU,
        parametreler: { baslangic: "2026-12-03", bitis: "2026-12-03" },
      }),
    );

    expect(sonuc).toMatchObject({
      durum: 200,
      bosSonuc: "program_gunu_yok",
      satirlar: [],
    });
    expect(istekSayisi()).toBe(0);
  });

  it("program günü var, katılım kaydı yoksa ikinci mesaj; senkron olsa da (AC-39.2)", async () => {
    const { depo, istekSayisi } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({
        depo,
        veriOku: async () => ({ ...VERI, kayitlar: [] }),
        parametreler: { ekip: "Ekip 1" },
      }),
    );

    expect(sonuc).toMatchObject({
      durum: 200,
      bosSonuc: "kayit_yok",
      filtre: { ekipler: ["Ekip 1"] },
      satirlar: [],
    });
    expect(istekSayisi()).toBe(0);
  });

  it("kayıtlar yalnızca başka ekipte ya da aralık dışındaysa ikinci mesaj", async () => {
    const veri: ListeGirdisi = {
      ...VERI,
      kayitlar: [
        { katilimciId: "b", gun: "2026-12-02", durum: "attended" },
        { katilimciId: "a", gun: "2026-12-01", durum: "attended" },
        { katilimciId: null, gun: "2026-12-02", durum: "attended" },
      ],
    };
    const sonuc = await katilimciListesineEris(
      girdi({
        veriOku: async () => veri,
        parametreler: {
          ekip: "Ekip 1",
          baslangic: "2026-12-02",
          bitis: "2026-12-02",
        },
      }),
    );

    expect(sonuc).toMatchObject({ bosSonuc: "kayit_yok", satirlar: [] });
  });

  it("program günü olmayan aralıkta kayıt da yoksa ilk mesaj (AC-39.3)", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({
        veriOku: async () => ({ ...BOSLUKLU, kayitlar: [] }),
        parametreler: { baslangic: "2026-12-03", bitis: "2026-12-03" },
      }),
    );

    expect(sonuc).toMatchObject({ bosSonuc: "program_gunu_yok" });
  });

  it("kayıt varsa mesaj yok; oran metni sayı ya da '—', NaN yok (AC-39.4)", async () => {
    // b'nin kaydı yok ve 2 Aralık'ın senkronu yok: b'nin paydası 1.
    // c pasif; a'nın kaydı var.
    const sonuc = await katilimciListesineEris(
      girdi({
        veriOku: async () => ({
          ...VERI,
          basariliSenkronGunleri: new Set(),
          kayitlar: [
            { katilimciId: "a", gun: "2026-12-01", durum: "attended" },
          ],
        }),
      }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");

    expect(sonuc.bosSonuc).toBeNull();
    expect(sonuc.satirlar.map((s) => s.oranMetni)).toEqual(["%100,0", "—"]);
    for (const s of sonuc.satirlar) {
      expect(s.oranMetni).not.toContain("NaN");
    }
  });
});

describe("dönem kısayolları (T-37.1)", () => {
  it("aktif sprint, programın bugünü kapsayan sprinti", async () => {
    const sprint = { baslangic: "2026-12-01", bitis: "2026-12-14" };
    const sonuc = await katilimciListesineEris(
      girdi({
        veriOku: async () => ({
          ...VERI,
          sprintler: [{ baslangic: "2026-11-17", bitis: "2026-11-30" }, sprint],
        }),
      }),
    );
    expect(sonuc).toMatchObject({
      kisayol: {
        bugun: "2026-12-06",
        aktifSprint: sprint,
        sinir: { ilk: "2026-12-01", son: "2026-12-02" },
      },
    });
  });

  it("bugünü kapsayan sprint yoksa aktif sprint yok", async () => {
    const sonuc = await katilimciListesineEris(girdi({}));
    expect(sonuc).toMatchObject({ kisayol: { aktifSprint: null } });
  });
});
