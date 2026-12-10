import { describe, expect, it } from "vitest";

import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";

import {
  katilimciListesiErisimi,
  katilimciListesineEris,
  type ListeErisimGirdisi,
} from "./erisim";
import type { ListeGirdisi, ListeVerisi } from "./liste";

const tamam = (girdi: ListeGirdisi): ListeVerisi => ({ durum: "tamam", girdi });

const ZAMAN = new Date("2026-12-06T09:00:00Z");
const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };

const VERI: ListeGirdisi = {
  katilimcilar: [
    {
      id: "a",
      ad: "Ayşe Kaya",
      rol: "Üye",
      ekip: "Ekip 1",
      baslangic: "2026-12-01",
      aktif: true,
    },
    {
      id: "b",
      ad: "Burak Er",
      rol: "Üye",
      ekip: "Ekip 2",
      baslangic: "2026-12-01",
      aktif: true,
    },
    {
      id: "c",
      ad: "Cem Ak",
      rol: "Üye",
      ekip: "Ekip 1",
      baslangic: "2026-12-01",
      aktif: false,
    },
  ],
  programGunleri: ["2026-12-01", "2026-12-02"],
  etkinlikler: [
    { id: "e1", gun: "2026-12-01", senkronBasarili: true },
    { id: "e2", gun: "2026-12-02", senkronBasarili: true },
  ],
  // a ve b 1 Aralık'taki etkinliğe katıldı, 2 Aralık'takine katılmadı. Kaydı
  // hiç olmayan seçimde tablo yerine mesaj çıktığı için (T-39.1) iki
  // etkinliğe de kayıt var.
  kayitlar: [
    { katilimciId: "a", etkinlikId: "e1", durum: "attended" },
    { katilimciId: "b", etkinlikId: "e1", durum: "attended" },
    { katilimciId: "a", etkinlikId: "e2", durum: "absent" },
    { katilimciId: "b", etkinlikId: "e2", durum: "absent" },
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
    veriOku: async () => tamam(VERI),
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
        {
          id: "d",
          ad: "Deniz Tan",
          rol: "Üye",
          ekip: "Ekip 3",
          baslangic: "2026-12-01",
          aktif: true,
        },
      ],
    };
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({
        depo,
        veriOku: async () => tamam(veri),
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
          return tamam(VERI);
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

  it("okuma hatasında boş liste dönüyor, durum 'hata' ve kayıt yazılmıyor", async () => {
    const { depo, kayitlar, istekSayisi } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({ depo, veriOku: async () => ({ durum: "hata" }) }),
    );

    expect(sonuc).toEqual({
      durum: 200,
      veriDurumu: "hata",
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
      kritikBosMetni: null,
      satirlar: [],
    });
    expect(kayitlar).toEqual([]);
    expect(istekSayisi()).toBe(0);
  });

  it("katılım okuma izni yoksa durum 'yetkisiz', satır ve kayıt yok", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({ depo, veriOku: async () => ({ durum: "yetkisiz" }) }),
    );
    expect(sonuc).toMatchObject({
      durum: 200,
      veriDurumu: "yetkisiz",
      bosSonuc: null,
      satirlar: [],
    });
    expect(kayitlar).toEqual([]);
  });

  it("program yoksa hata değil boş durum: ilk boş sonuç mesajı", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({ depo, veriOku: async () => ({ durum: "program_yok" }) }),
    );
    expect(sonuc).toMatchObject({
      durum: 200,
      veriDurumu: "program_yok",
      bosSonuc: "program_gunu_yok",
      satirlar: [],
    });
    expect(kayitlar).toEqual([]);
  });

  it("görünüm yoksa katılımcılar oranları '—' ile listeleniyor ve kayda geçiyor", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris(
      girdi({
        depo,
        veriOku: async () => ({
          durum: "gorunum_yok",
          girdi: { ...VERI, etkinlikler: [], kayitlar: [] },
        }),
      }),
    );
    expect(sonuc).toMatchObject({
      durum: 200,
      veriDurumu: "gorunum_yok",
      bosSonuc: null,
    });
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.satirlar.map((s) => s.id)).toEqual(["a", "b"]);
    for (const s of sonuc.satirlar) {
      expect(s.oranMetni).toBe("—");
      expect(s.katildigiEtkinlik + s.devamsizEtkinlik).toBe(0);
    }
    // Ad gösterildiği için erişim kaydı yine yazılır.
    expect(kayitlar.map((k) => k.katilimciId)).toEqual(["a", "b"]);
  });
});

describe("Yalnızca Kritik Durumdakileri Göster (T-28.1)", () => {
  // a ve b: iki etkinliğin birine katıldı, oran %50.
  const filtreli = (esik: number) =>
    girdi({
      parametreler: { devam: "kritik" },
      veriOku: async () => tamam({ ...VERI, esik }),
    });

  it("açıkken Kritik ve Sınırda kalıyor, durum etiketiyle", async () => {
    const kritik = await katilimciListesineEris(filtreli(80));
    if (kritik.durum !== 200) throw new Error("200 bekleniyordu");
    expect(kritik.satirlar.map((s) => [s.id, s.durum])).toEqual([
      ["a", "kritik"],
      ["b", "kritik"],
    ]);
    const sinirda = await katilimciListesineEris(filtreli(50));
    if (sinirda.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sinirda.satirlar.map((s) => s.durum)).toEqual([
      "sinirda",
      "sinirda",
    ]);
  });

  it("Normal satır kalmazsa metin çıkıyor, erişim kaydı yazılmıyor", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciListesineEris({
      ...filtreli(40),
      depo,
    });
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.satirlar).toEqual([]);
    expect(sonuc.kritikBosMetni).toBe(
      "Kritik eşiğin altında ekip veya katılımcı bulunmuyor.",
    );
    expect(kayitlar).toEqual([]);
  });

  it("kapatınca satır sayısı ilk hâline dönüyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ veriOku: async () => tamam({ ...VERI, esik: 40 }) }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.satirlar).toHaveLength(2);
    expect(sonuc.kritikBosMetni).toBeNull();
  });
});

describe("devam oranına göre sıralama (T-29.1)", () => {
  const veri: ListeGirdisi = {
    ...VERI,
    kayitlar: [
      ...VERI.kayitlar.filter(
        (k) => !(k.katilimciId === "a" && k.etkinlikId === "e2"),
      ),
      { katilimciId: "a", etkinlikId: "e2", durum: "attended" },
    ],
  };

  it("artan ve azalan; adresteki sıralama filtrede kalıyor", async () => {
    const artan = await katilimciListesineEris(
      girdi({
        parametreler: { sirala: "devam" },
        veriOku: async () => tamam(veri),
      }),
    );
    if (artan.durum !== 200) throw new Error("200 bekleniyordu");
    expect(artan.filtre.siralama).toEqual({ alan: "devam", yon: "artan" });
    expect(artan.satirlar.map((s) => s.id)).toEqual(["b", "a"]);

    const azalan = await katilimciListesineEris(
      girdi({
        parametreler: { sirala: "devam", yon: "azalan" },
        veriOku: async () => tamam(veri),
      }),
    );
    if (azalan.durum !== 200) throw new Error("200 bekleniyordu");
    expect(azalan.satirlar.map((s) => s.id)).toEqual(["a", "b"]);
  });

  it("filtre açıkken yalnızca görünen satırlar sıralanıyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({
        parametreler: { sirala: "devam", devam: "kritik" },
        veriOku: async () => tamam({ ...veri, esik: 80 }),
      }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.satirlar.map((s) => s.id)).toEqual(["b"]);
  });

  it("tanınmayan alan yok sayılıyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ parametreler: { sirala: "ad" } }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.filtre.siralama).toBeNull();
  });
});

describe("tarih aralığı (T-36.1)", () => {
  it("program sınırı seçiciye veriliyor", async () => {
    const sonuc = await katilimciListesineEris(girdi({}));
    expect(sonuc).toMatchObject({
      sinir: { ilk: "2026-12-01", son: "2026-12-02" },
    });
  });

  it("aralıkta oranlar yalnızca aralıktaki etkinliklerle hesaplanıyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ parametreler: { baslangic: "2026-12-02", bitis: "2026-12-02" } }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.filtre.tarih).toEqual({
      tur: "aralik",
      baslangic: "2026-12-02",
      bitis: "2026-12-02",
    });
    // Aralıktaki tek etkinlik (2 Aralık) Katılmadı.
    for (const s of sonuc.satirlar) {
      expect(s).toMatchObject({
        katildigiEtkinlik: 0,
        devamsizEtkinlik: 1,
        sayilanEtkinlik: 1,
      });
    }
  });

  it("program dışına taşan aralık Tüm Program'a düşüyor", async () => {
    const sonuc = await katilimciListesineEris(
      girdi({ parametreler: { baslangic: "2026-11-30", bitis: "2026-12-02" } }),
    );
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.filtre.tarih).toEqual({ tur: "tum-program" });
    expect(sonuc.satirlar[0]).toMatchObject({ sayilanEtkinlik: 2 });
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
        veriOku: async () => tamam(BOSLUKLU),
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
        veriOku: async () => tamam({ ...VERI, kayitlar: [] }),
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
        { katilimciId: "b", etkinlikId: "e2", durum: "attended" },
        { katilimciId: "a", etkinlikId: "e1", durum: "attended" },
        { katilimciId: null, etkinlikId: "e2", durum: "attended" },
      ],
    };
    const sonuc = await katilimciListesineEris(
      girdi({
        veriOku: async () => tamam(veri),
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
        veriOku: async () => tamam({ ...BOSLUKLU, kayitlar: [] }),
        parametreler: { baslangic: "2026-12-03", bitis: "2026-12-03" },
      }),
    );

    expect(sonuc).toMatchObject({ bosSonuc: "program_gunu_yok" });
  });

  it("kayıt varsa mesaj yok; oran metni sayı ya da '—', NaN yok (AC-39.4)", async () => {
    // Hiçbir etkinliğin senkronu yok: kaydı olmayan etkinlikler Kayıt eksik.
    // a'nın 1 Aralık'ta kaydı var (%100); b'nin hiç kaydı yok (payda 0, "—").
    // c pasif.
    const sonuc = await katilimciListesineEris(
      girdi({
        veriOku: async () =>
          tamam({
            ...VERI,
            etkinlikler: VERI.etkinlikler.map((e) => ({
              ...e,
              senkronBasarili: false,
            })),
            kayitlar: [
              { katilimciId: "a", etkinlikId: "e1", durum: "attended" },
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
        veriOku: async () =>
          tamam({
            ...VERI,
            sprintler: [
              { baslangic: "2026-11-17", bitis: "2026-11-30" },
              sprint,
            ],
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
