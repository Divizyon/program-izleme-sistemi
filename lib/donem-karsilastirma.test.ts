import { describe, expect, it } from "vitest";

import {
  adlaAra,
  aradakiDonemler,
  degisim,
  donemSirasi,
  ekibeGoreGrupla,
  ekipDegisimleri,
  ekipDegisimleri360,
  KARSILASTIRMA_METINLERI as M,
  katilimciDegisimleri,
  programDegisimi,
  secimiDegistir,
  varsayilanSecim,
  yetkinligeGoreSirala,
  YON_GORUNUMU,
  type DonemSecenegi,
  type EkipPuanKaydi,
  type KarsilastirmaSecimi,
  type PuanKaydi,
} from "./donem-karsilastirma";

// Seçici sırası: en yeni üstte (E5-T01).
const S4: DonemSecenegi = { anahtar: "s4", ad: "Sprint 4" };
const S3: DonemSecenegi = { anahtar: "s3", ad: "Sprint 3" };
const S2: DonemSecenegi = { anahtar: "s2", ad: "Sprint 2" };
const S1: DonemSecenegi = { anahtar: "s1", ad: "Sprint 1" };
const SECENEKLER = [S4, S3, S2, S1];

function kayit(ek: Partial<PuanKaydi>): PuanKaydi {
  return {
    donem: "s3",
    katilimciId: "ali",
    katilimciAdi: "Ali Kaya",
    ekip: "Kuzey",
    yetkinlik: "İletişim",
    degerlendirici: "genel",
    puan: 3,
    akranEsigiAltinda: false,
    ...ek,
  };
}

// Örnek veri: Sprint 3 → Sprint 4.
const KAYITLAR: PuanKaydi[] = [
  // Ali (Kuzey): İletişim 3 → 3.5; Takım 4 → 3.8
  kayit({ puan: 3 }),
  kayit({ donem: "s4", puan: 3.5 }),
  kayit({ yetkinlik: "Takım çalışması", puan: 4 }),
  kayit({ donem: "s4", yetkinlik: "Takım çalışması", puan: 3.8 }),
  // Ece (Kuzey): İletişim 2 → 2
  kayit({ katilimciId: "ece", katilimciAdi: "Ece Şahin", puan: 2 }),
  kayit({
    donem: "s4",
    katilimciId: "ece",
    katilimciAdi: "Ece Şahin",
    puan: 2,
  }),
  // Can (Güney): İletişim 4 → akran eşiği altında (Sprint 4)
  kayit({
    katilimciId: "can",
    katilimciAdi: "Can Demir",
    ekip: "Güney",
    puan: 4,
  }),
  kayit({
    donem: "s4",
    katilimciId: "can",
    katilimciAdi: "Can Demir",
    ekip: "Güney",
    puan: null,
    akranEsigiAltinda: true,
  }),
  // Buse (Güney): yalnızca Sprint 4'te değerlendirildi
  kayit({
    donem: "s4",
    katilimciId: "buse",
    katilimciAdi: "Buse Öz",
    ekip: "Güney",
    puan: 3.1,
  }),
  // Batı ekibi yalnızca Sprint 3'te
  kayit({
    katilimciId: "deniz",
    katilimciAdi: "Deniz Ay",
    ekip: "Batı",
    puan: 2.5,
  }),
  // Öz değerlendirme (değerlendirici türü)
  kayit({ degerlendirici: "oz", puan: 4 }),
  kayit({ donem: "s4", degerlendirici: "oz", puan: 4.5 }),
];

const SECIM = varsayilanSecim(SECENEKLER) as Extract<
  KarsilastirmaSecimi,
  { durum: "secili" }
>;

describe("dönem seçimi (US-5.2.1)", () => {
  it("açılışta sonucu olan son iki ardışık dönem: eski başlangıç, yeni karşılaştırma", () => {
    expect(SECIM).toEqual({
      durum: "secili",
      baslangic: S3,
      karsilastirma: S4,
    });
  });

  it("tek dönem varsa karşılaştırma yapılamaz; dönem yoksa ayrı mesaj", () => {
    expect(varsayilanSecim([S1])).toEqual({ durum: "tek_donem" });
    expect(varsayilanSecim([])).toEqual({ durum: "donem_yok" });
    expect(M.tekDonem).toMatch(/karşılaştırma/);
  });

  it("ardışık olmayan iki dönem seçilebilir; eski olan başlangıç olur", () => {
    const { secim, hata } = secimiDegistir(
      SECIM,
      "baslangic",
      "s1",
      SECENEKLER,
    );
    expect(hata).toBeNull();
    expect(secim).toEqual({
      durum: "secili",
      baslangic: S1,
      karsilastirma: S4,
    });
    // Karşılaştırma kutusundan eski dönem seçilse de sıra düzelir.
    const ters = secimiDegistir(secim, "karsilastirma", "s2", SECENEKLER).secim;
    expect(ters).toEqual({ durum: "secili", baslangic: S1, karsilastirma: S2 });
  });

  it("aynı dönem iki kez seçilemez", () => {
    const { secim, hata } = secimiDegistir(
      SECIM,
      "baslangic",
      "s4",
      SECENEKLER,
    );
    expect(hata).toBe(M.ayniDonem);
    expect(secim).toBe(SECIM);
  });

  it("aradaki dönemler eskiden yeniye", () => {
    const { secim } = secimiDegistir(SECIM, "baslangic", "s1", SECENEKLER);
    expect(aradakiDonemler(SECENEKLER, secim).map((s) => s.ad)).toEqual([
      "Sprint 2",
      "Sprint 3",
    ]);
    expect(aradakiDonemler(SECENEKLER, SECIM)).toEqual([]);
  });
});

describe("değişim", () => {
  it("360'ın iki değerinin farkı; kayan nokta artığı yok", () => {
    expect(degisim(3, 3.5)).toEqual({
      baslangic: 3,
      karsilastirma: 3.5,
      fark: 0.5,
      yon: "artis",
    });
    expect(degisim(0.1, 0.3).fark).toBe(0.2);
    expect(degisim(4, 3.8).yon).toBe("azalis");
    expect(degisim(2, 2).yon).toBe("degisim_yok");
  });

  it("yön sayıya bakmadan ayırt edilir (işaret ve yazı)", () => {
    expect(YON_GORUNUMU.artis).toEqual({ isaret: "▲", metin: "Artış" });
    expect(YON_GORUNUMU.azalis).toEqual({ isaret: "▼", metin: "Azalış" });
    expect(YON_GORUNUMU.degisim_yok).toEqual({
      isaret: "●",
      metin: "Değişim yok",
    });
  });
});

describe("program (US-5.2.2)", () => {
  it("her yetkinlikte iki dönemin katılımcı ortalaması ve değişimi", () => {
    const p = programDegisimi(KAYITLAR, SECIM);
    // İletişim S3: (3 + 2 + 4 + 2.5) / 4 = 2.875 · S4: (3.5 + 2 + 3.1) / 3 (Can eşik altında)
    const iletisim = p.find((y) => y.yetkinlik === "İletişim")!.hucre;
    expect(iletisim).toEqual({
      durum: "var",
      degisim: degisim(2.875, 2.86666666667),
    });
    const takim = p.find((y) => y.yetkinlik === "Takım çalışması")!.hucre;
    expect(takim).toMatchObject({
      durum: "var",
      degisim: { fark: -0.2, yon: "azalis" },
    });
  });

  it("dönem seçimi değişince yeniden hesaplanır", () => {
    const tek = varsayilanSecim([S1]);
    expect(programDegisimi(KAYITLAR, tek)).toEqual([]);
  });
});

describe("ekip, katılımcı ortalaması (E5-T06 işaretleri)", () => {
  const ekipler = ekipDegisimleri(KAYITLAR, SECIM);

  it("ekip değeri katılımcı ortalaması (eşik altı puan girmez)", () => {
    const kuzey = ekipler.find((e) => e.ekip === "Kuzey")!;
    expect(kuzey).toMatchObject({
      yetkinlikler: [
        {
          yetkinlik: "İletişim",
          hucre: {
            degisim: { baslangic: 2.5, karsilastirma: 2.75, fark: 0.25 },
          },
        },
        { yetkinlik: "Takım çalışması", hucre: { degisim: { fark: -0.2 } } },
      ],
    });
  });
});

describe("ekip, ekranda 360 değeri (US-5.2.3)", () => {
  // 360'ın ekip ortalaması (team_competency_score); katılımcı ortalamasından
  // bilerek farklı, değer buradan gelmeli.
  const EKIP_PUANLARI: EkipPuanKaydi[] = [
    { donem: "s3", ekip: "Kuzey", yetkinlik: "İletişim", puan: 2.6 },
    { donem: "s4", ekip: "Kuzey", yetkinlik: "İletişim", puan: 2.9 },
    { donem: "s3", ekip: "Kuzey", yetkinlik: "Takım çalışması", puan: 4 },
    { donem: "s4", ekip: "Kuzey", yetkinlik: "Takım çalışması", puan: 3.8 },
    { donem: "s3", ekip: "Güney", yetkinlik: "İletişim", puan: 4 },
    { donem: "s4", ekip: "Güney", yetkinlik: "İletişim", puan: 3.4 },
    { donem: "s3", ekip: "Batı", yetkinlik: "İletişim", puan: 2.5 },
  ];
  const ekipler = ekipDegisimleri360(KAYITLAR, EKIP_PUANLARI, SECIM);

  it("iki dönemde de sonucu olan ekipler değişimle; tek dönemli ekip nedeniyle", () => {
    expect(ekipler.map((e) => [e.ekip, e.durum])).toEqual([
      ["Batı", "tek_donem"],
      ["Güney", "iki_donem"],
      ["Kuzey", "iki_donem"],
    ]);
    expect(ekipler[0]).toMatchObject({ neden: M.ekipTekDonem("Sprint 3") });
  });

  it("ekip değeri 360'ın ekip ortalaması; yeniden hesaplanmaz", () => {
    const kuzey = ekipler.find((e) => e.ekip === "Kuzey")!;
    expect(kuzey).toMatchObject({
      yetkinlikler: [
        {
          yetkinlik: "İletişim",
          hucre: {
            degisim: { baslangic: 2.6, karsilastirma: 2.9, fark: 0.3 },
          },
        },
        { yetkinlik: "Takım çalışması", hucre: { degisim: { fark: -0.2 } } },
      ],
    });
  });

  it("türe göre ekip değeri 360'tan gelmiyor: veri yok", () => {
    const oz = ekipDegisimleri360(KAYITLAR, EKIP_PUANLARI, SECIM, "oz");
    expect(oz.find((e) => e.ekip === "Kuzey")).toEqual({
      ekip: "Kuzey",
      durum: "tur_yok",
      neden: M.ekipTurYok,
    });
  });

  it("seçilen yetkinlikteki değişime göre sıralanır; değişimi olmayan sonda", () => {
    expect(
      yetkinligeGoreSirala(ekipler, "İletişim").map((e) => e.ekip),
    ).toEqual(["Kuzey", "Güney", "Batı"]);
  });
});

describe("katılımcı (US-5.2.4)", () => {
  const kisiler = katilimciDegisimleri(KAYITLAR, SECIM);
  const bul = (id: string) => kisiler.find((k) => k.katilimciId === id)!;

  it("yetkinlik bazında başlangıç, karşılaştırma ve değişim", () => {
    expect(bul("ali").yetkinlikler).toEqual([
      {
        yetkinlik: "İletişim",
        hucre: { durum: "var", degisim: degisim(3, 3.5) },
      },
      {
        yetkinlik: "Takım çalışması",
        hucre: { durum: "var", degisim: degisim(4, 3.8) },
      },
    ]);
  });

  it("yalnızca bir dönemde değerlendirilen: değişim yok, hangi dönemde olmadığı yazar", () => {
    expect(bul("buse").yetkinlikler[0].hucre).toEqual({
      durum: "yok",
      neden: "Sprint 3 döneminde değerlendirmesi yok",
    });
    expect(bul("deniz").yetkinlikler[0].hucre).toEqual({
      durum: "yok",
      neden: "Sprint 4 döneminde değerlendirmesi yok",
    });
  });

  it("bir dönemde akran eşiği altında: o puanın değişimi gösterilmez", () => {
    expect(bul("can").yetkinlikler[0].hucre).toEqual({
      durum: "yok",
      neden: M.akranEsigi("Sprint 4"),
    });
  });

  it("değişim değerlendirici türüne göre de görülür", () => {
    const oz = katilimciDegisimleri(KAYITLAR, SECIM, "oz");
    expect(oz).toHaveLength(1);
    expect(oz[0].yetkinlikler[0].hucre).toEqual({
      durum: "var",
      degisim: degisim(4, 4.5),
    });
  });

  it("ekiplere göre gruplanır ve adla aranır", () => {
    expect(ekibeGoreGrupla(kisiler).map((g) => g.ekip)).toEqual([
      "Batı",
      "Güney",
      "Kuzey",
    ]);
    expect(adlaAra(kisiler, "  ECE ").map((k) => k.katilimciId)).toEqual([
      "ece",
    ]);
    expect(adlaAra(kisiler, "öz").map((k) => k.katilimciId)).toEqual(["buse"]);
    expect(adlaAra(kisiler, "")).toHaveLength(kisiler.length);
  });
});

describe("dönemlerin sırayla sonucu", () => {
  it("aradaki dönemler dahil, eskiden yeniye program değeri", () => {
    const kayitlar = [
      ...KAYITLAR,
      kayit({ donem: "s2", puan: 1 }),
      kayit({ donem: "s2", katilimciId: "ece", puan: 2 }),
    ];
    const secim = secimiDegistir(SECIM, "baslangic", "s2", SECENEKLER).secim;
    const donemler = [
      (secim as Extract<KarsilastirmaSecimi, { durum: "secili" }>).baslangic,
      ...aradakiDonemler(SECENEKLER, secim),
      S4,
    ];
    expect(donemler.map((d) => d.ad)).toEqual([
      "Sprint 2",
      "Sprint 3",
      "Sprint 4",
    ]);
    const satirlar = donemSirasi(kayitlar, donemler);
    expect(satirlar.find((s) => s.yetkinlik === "İletişim")).toEqual({
      yetkinlik: "İletişim",
      // S2: (1+2)/2 · S3: (3+2+4+2.5)/4 · S4: (3.5+2+3.1)/3 (Can eşik altında)
      degerler: [1.5, 2.875, 2.86666666667],
    });
  });
});
