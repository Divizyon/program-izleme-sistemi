import { describe, expect, it } from "vitest";

import {
  donemSprinti,
  donemSprintHaritasi,
  ekipGelisimIsaretleri,
  gelisimDegisimi,
  gelisimDegisimleri,
  gelisimIsaretSprinti,
  gelisimNedeni,
  isaretlilerUstte,
  ISARETLENEN_KATILIM_DURUMLARI,
  katilimNedeni,
  oncekiSprint,
  uretimNedeni,
  VERI_EKSIK,
  type DikkatNedeni,
} from "./dikkat-isaretleri";
import type { GelisimSatiri } from "./gelisim-sutunu";
import type { IlerlemeVerisi, YetkinlikIsareti } from "./ilerleme-isareti";
import type { Sprint } from "./program-secimi";

const P1 = "11111111-1111-4111-8111-111111111111";
const P2 = "22222222-2222-4222-8222-222222222222";

function sprint(id: number, baslangic: string, bitis: string): Sprint {
  return { id, programId: 1, ad: `Sprint ${id}`, baslangic, bitis };
}

const S1 = sprint(1, "2026-11-19", "2026-11-25");
const S2 = sprint(2, "2026-11-26", "2026-12-02");
const S3 = sprint(3, "2026-12-03", "2026-12-09");
const S4 = sprint(4, "2026-12-10", "2026-12-16");
const SPRINTLER = [S1, S2, S3, S4];

function satir(p: Partial<GelisimSatiri>): GelisimSatiri {
  return {
    period_id: P1,
    sprint_id: 2,
    team_id: 10,
    result_status: "published",
    published_at: "2026-12-05T20:59:00Z",
    sprint_average_score: 3.5,
    ...p,
  };
}

function isaret(p: Partial<YetkinlikIsareti>): YetkinlikIsareti {
  return {
    donem: "sprint:2:system",
    yetkinlikId: "iletisim",
    yetkinlikAdi: "İletişim",
    duzey: "ekip",
    ekipId: "Atlas",
    ekipAdi: "Atlas",
    katilimciId: null,
    katilimciAdi: null,
    tur: "ilerleme_yok",
    kaynak: "iki_donem",
    esik: 0,
    varsayilanEsik: true,
    degisim: 0,
    ...p,
  };
}

function veri(isaretler: YetkinlikIsareti[]): IlerlemeVerisi {
  return { isaretler, kirilim: [] };
}

const EKIPLER = [
  { id: 10, ad: "Atlas" },
  { id: 11, ad: "Bora" },
];

describe("katılım nedeni (Epic 2)", () => {
  it("kritik eşiğin altı Kritik", () => {
    expect(katilimNedeni(62, 80)).toEqual({
      sutun: "katilim",
      metin: "Katılım: Kritik",
    });
  });

  it("Sınırda bu kartta işaretlenmez (Epic 7)", () => {
    expect(ISARETLENEN_KATILIM_DURUMLARI.has("sinirda")).toBe(false);
    expect(katilimNedeni(80, 80)).toBeNull();
  });

  it("normal ve oranı olmayan ekip işaretsiz", () => {
    expect(katilimNedeni(95, 80)).toBeNull();
    expect(katilimNedeni(null, 80)).toBeNull();
  });

  it("Epic 2'nin yuvarlamasıyla: %79,5 Sınırda sayılır, Kritik değil", () => {
    expect(katilimNedeni(79.5, 80)).toBeNull();
    expect(katilimNedeni(79.4, 80)?.metin).toBe("Katılım: Kritik");
  });
});

describe("üretim nedeni (Epic 3)", () => {
  it("yalnız Geride işaretlenir", () => {
    expect(
      uretimNedeni({
        durum: "geride",
        gecikmisKartlar: ["k1"],
        tarihiEksikKartlar: [],
      }),
    ).toEqual({ sutun: "uretim", metin: "Üretim: Geride" });
    expect(uretimNedeni({ durum: "planinda" })).toBeNull();
    expect(
      uretimNedeni({ durum: "veri_eksik", tarihiEksikKartlar: [] }),
    ).toBeNull();
  });

  it("durum yoksa (aktif olmayan sprint) işaret yok", () => {
    expect(uretimNedeni(null)).toBeNull();
  });
});

describe("gelişim nedeni (Epic 5)", () => {
  it("hangisi ve kaç yetkinlik yazar; geriledi önce", () => {
    expect(gelisimNedeni({ ilerlemeYok: 2, geriledi: 1 })?.metin).toBe(
      "Gelişim: 1 yetkinlikte geriledi, 2 yetkinlikte ilerleme yok",
    );
    expect(gelisimNedeni({ ilerlemeYok: 1, geriledi: 0 })?.metin).toBe(
      "Gelişim: 1 yetkinlikte ilerleme yok",
    );
  });

  it("sayım yoksa ya da sıfırsa işaret yok", () => {
    expect(gelisimNedeni(undefined)).toBeNull();
    expect(gelisimNedeni({ ilerlemeYok: 0, geriledi: 0 })).toBeNull();
  });
});

describe("dönem → sprint eşlemesi", () => {
  const harita = donemSprintHaritasi([
    satir({ period_id: P1, sprint_id: 3 }),
    satir({ period_id: P2, sprint_id: undefined }),
  ]);

  it("sprint anahtarı doğrudan, kaynağı ne olursa olsun", () => {
    expect(donemSprinti("sprint:2:system", harita)).toBe(2);
    expect(donemSprinti("sprint:2:peer_import", harita)).toBe(2);
  });

  it("360 dönem anahtarı pizle_360_donem_v1.sprint_id ile", () => {
    expect(donemSprinti(`donem:${P1}`, harita)).toBe(3);
  });

  it("sprinti olmayan ya da bilinmeyen dönem eşleşmez", () => {
    expect(donemSprinti(`donem:${P2}`, harita)).toBeNull();
    expect(donemSprinti("donem:bilinmiyor", harita)).toBeNull();
    expect(donemSprinti("baska", harita)).toBeNull();
  });
});

describe("ekip gelişim işaretleri", () => {
  it("hedef sprintteki ekip düzeyi işaretler ekip kimliğine göre sayılır", () => {
    const { sayimlar, eslesmeyen } = ekipGelisimIsaretleri(
      veri([
        isaret({ yetkinlikId: "a", tur: "ilerleme_yok" }),
        isaret({ yetkinlikId: "b", tur: "geriledi" }),
        isaret({ yetkinlikId: "c", ekipAdi: "Bora", ekipId: "Bora" }),
        // başka sprint, program ve katılımcı düzeyi sayılmaz
        isaret({ yetkinlikId: "d", donem: "sprint:1:system" }),
        isaret({ yetkinlikId: "e", duzey: "program", ekipAdi: null }),
        isaret({ yetkinlikId: "f", duzey: "katilimci", katilimciId: "k1" }),
      ]),
      2,
      EKIPLER,
      new Map(),
    );
    expect(sayimlar.get(10)).toEqual({ ilerlemeYok: 1, geriledi: 1 });
    expect(sayimlar.get(11)).toEqual({ ilerlemeYok: 1, geriledi: 0 });
    expect(eslesmeyen).toEqual({ ekip: 0, donem: 0 });
  });

  it("aynı yetkinlik iki kaynaktan bir kez sayılır; geriledi ağır basar", () => {
    const { sayimlar } = ekipGelisimIsaretleri(
      veri([
        isaret({ tur: "ilerleme_yok", kaynak: "iki_donem" }),
        isaret({ tur: "geriledi", kaynak: "donem_ici_envanter" }),
        isaret({ tur: "ilerleme_yok", kaynak: "donem_ici_envanter" }),
      ]),
      2,
      EKIPLER,
      new Map(),
    );
    expect(sayimlar.get(10)).toEqual({ ilerlemeYok: 0, geriledi: 1 });
  });

  it("eşleşmeyen ekip ve dönem işaretsiz kalır, sayısı döner (uydurma yok)", () => {
    const { sayimlar, eslesmeyen } = ekipGelisimIsaretleri(
      veri([
        isaret({ ekipAdi: "atlas" }), // büyük-küçük harf farkı eşleşmez
        isaret({ ekipAdi: "Yok Ekip" }),
        isaret({ donem: `donem:${P2}` }),
        isaret({ donem: `donem:${P2}`, yetkinlikId: "b" }),
      ]),
      2,
      EKIPLER,
      new Map(),
    );
    expect(sayimlar.size).toBe(0);
    expect(eslesmeyen).toEqual({ ekip: 2, donem: 1 });
  });

  it("ekip adının baştaki ve sondaki boşluğu yok sayılır", () => {
    const { sayimlar } = ekipGelisimIsaretleri(
      veri([isaret({ ekipAdi: " Atlas " })]),
      2,
      EKIPLER,
      new Map(),
    );
    expect(sayimlar.get(10)).toEqual({ ilerlemeYok: 1, geriledi: 0 });
  });

  it("360 dönem anahtarı sprinte görünümle eşlenir", () => {
    const { sayimlar } = ekipGelisimIsaretleri(
      veri([isaret({ donem: `donem:${P1}` })]),
      3,
      EKIPLER,
      donemSprintHaritasi([satir({ period_id: P1, sprint_id: 3 })]),
    );
    expect(sayimlar.get(10)).toEqual({ ilerlemeYok: 1, geriledi: 0 });
  });

  it("hedef sprint yoksa işaret yok", () => {
    const { sayimlar } = ekipGelisimIsaretleri(
      veri([isaret({})]),
      null,
      EKIPLER,
      new Map(),
    );
    expect(sayimlar.size).toBe(0);
  });
});

describe("önceki sprint", () => {
  it("seçili sprintten hemen önce başlayan", () => {
    expect(oncekiSprint(SPRINTLER, S3)).toBe(S2);
    expect(oncekiSprint([S3, S1, S2], S3)).toBe(S2);
  });

  it("ilk sprintte önceki yok", () => {
    expect(oncekiSprint(SPRINTLER, S1)).toBeNull();
  });
});

describe("gelişim işaretinin sprinti", () => {
  const satirlar = [
    satir({ sprint_id: 2, published_at: "2026-12-05T20:59:00Z" }),
    satir({
      period_id: P2,
      sprint_id: 3,
      published_at: "2026-12-12T20:59:00Z",
    }),
  ];

  it("aktif değilse seçili sprint", () => {
    expect(gelisimIsaretSprinti(S2, false, SPRINTLER, satirlar)).toBe(2);
  });

  it("aktif sprintte son yayımlanmış dönemin sprinti", () => {
    expect(gelisimIsaretSprinti(S4, true, SPRINTLER, satirlar)).toBe(3);
  });

  it("aktif sprintte önceki yayımlanmış dönem yoksa null", () => {
    expect(gelisimIsaretSprinti(S2, true, SPRINTLER, [])).toBeNull();
  });
});

describe("gelişim değişimi (T-3.4 kuralı)", () => {
  it("iki değer yan yana ve farkı, yeniden hesap yok", () => {
    expect(gelisimDegisimi(3.75, 3.5)).toEqual({
      durum: "var",
      puan: { ilk: 3.5, son: 3.75, fark: 0.25 },
      metin: "3,5 → 3,75 (+0,25)",
    });
    expect(gelisimDegisimi(3.2, 3.5)).toMatchObject({
      metin: "3,5 → 3,2 (−0,3)",
    });
  });

  it("önceki sprintte sonuç yoksa Veri eksik", () => {
    expect(gelisimDegisimi(3.75, null)).toEqual({
      durum: "veri_eksik",
      metin: VERI_EKSIK,
    });
  });

  it("seçili sprintte değer yoksa değişim gösterilmez", () => {
    expect(gelisimDegisimi(null, 3.5)).toEqual({ durum: "yok" });
  });

  it("satırlardan seçili ve önceki sprintin ortalamaları alınır", () => {
    const degisim = gelisimDegisimleri(
      [
        satir({ sprint_id: 2, sprint_average_score: 3.5 }),
        satir({ period_id: P2, sprint_id: 3, sprint_average_score: 4 }),
      ],
      3,
      2,
    );
    expect(degisim(10)).toMatchObject({
      durum: "var",
      metin: "3,5 → 4 (+0,5)",
    });
    expect(degisim(11)).toEqual({ durum: "yok" });
  });

  it("önceki sprint yoksa (ilk sprint) Veri eksik", () => {
    const degisim = gelisimDegisimleri([satir({ sprint_id: 1 })], 1, null);
    expect(degisim(10)).toEqual({ durum: "veri_eksik", metin: VERI_EKSIK });
  });
});

describe("işaretliler üstte", () => {
  it("işaretli ekipler üstte, grup içinde sıra korunur", () => {
    const neden: DikkatNedeni = { sutun: "uretim", metin: "Üretim: Geride" };
    const satirlar = [
      { id: 1, ad: "A" },
      { id: 2, ad: "B" },
      { id: 3, ad: "C" },
      { id: 4, ad: "D" },
    ];
    const nedenler = new Map([
      [3, [neden]],
      [1, []],
      [4, [neden]],
    ]);
    expect(isaretlilerUstte(satirlar, nedenler).map((s) => s.id)).toEqual([
      3, 4, 1, 2,
    ]);
  });
});
