import { describe, expect, it } from "vitest";

import {
  degerlendiriciKirilimi,
  ekipListesi,
  genelOzet,
  guncelIsaretler,
  karsilastirmaDonemleri,
  katilimciListesi,
  kisininYaDaEkibinIsaretleri,
  programListesi,
  yetkinlikteEkipler,
  yetkinlikteKatilimcilar,
  type IlerlemeGirdisi,
  type YetkinlikIsareti,
} from "./ilerlemeyen-yetkinlikler";

// Sahte veri: E5-T06'nın işaretleri gelene kadar. Dönemler d1 → d3 (son).
const isaret = (ek: Partial<YetkinlikIsareti>): YetkinlikIsareti => ({
  donem: "d3",
  yetkinlikId: "iletisim",
  yetkinlikAdi: "İletişim",
  duzey: "program",
  ekipId: null,
  ekipAdi: null,
  katilimciId: null,
  katilimciAdi: null,
  tur: "ilerleme_yok",
  kaynak: "iki_donem",
  esik: 0.2,
  varsayilanEsik: false,
  degisim: 0.1,
  ...ek,
});

const ekip = (id: string, ad: string, ek: Partial<YetkinlikIsareti> = {}) =>
  isaret({ duzey: "ekip", ekipId: id, ekipAdi: ad, ...ek });
const kisi = (
  id: string,
  ad: string,
  ekipId: string,
  ekipAdi: string,
  ek: Partial<YetkinlikIsareti> = {},
) =>
  isaret({
    duzey: "katilimci",
    katilimciId: id,
    katilimciAdi: ad,
    ekipId,
    ekipAdi,
    ...ek,
  });

const GIRDI: IlerlemeGirdisi = {
  donemler: ["d1", "d2", "d3"],
  isaretler: [
    // Program: İletişim üç dönemdir ilerlemiyor; Takım çalışması geriledi.
    isaret({ donem: "d1" }),
    isaret({ donem: "d2" }),
    isaret({}),
    isaret({
      yetkinlikId: "takim",
      yetkinlikAdi: "Takım çalışması",
      tur: "geriledi",
      degisim: -0.3,
    }),
    // Problem çözme: d1'de işaretli, d2'de değil, d3'te yine → 1 dönem.
    isaret({
      donem: "d1",
      yetkinlikId: "problem",
      yetkinlikAdi: "Problem çözme",
    }),
    isaret({ yetkinlikId: "problem", yetkinlikAdi: "Problem çözme" }),
    // Ekipler
    ekip("e2", "Boğaz"),
    ekip("e1", "Atlas"),
    ekip("e1", "Atlas", {
      yetkinlikId: "takim",
      yetkinlikAdi: "Takım çalışması",
    }),
    ekip("e1", "Atlas", {
      donem: "d2",
      yetkinlikId: "takim",
      yetkinlikAdi: "Takım çalışması",
      tur: "geriledi",
    }),
    // Katılımcılar
    kisi("k1", "Ece", "e1", "Atlas"),
    kisi("k1", "Ece", "e1", "Atlas", {
      yetkinlikId: "takim",
      yetkinlikAdi: "Takım çalışması",
      tur: "geriledi",
    }),
    kisi("k2", "Ali", "e2", "Boğaz"),
    kisi("k3", "Can", "e1", "Atlas"),
  ],
  kirilim: [
    {
      donem: "d3",
      yetkinlikId: "iletisim",
      duzey: "program",
      ekipId: null,
      katilimciId: null,
      degerlendirici: "self",
      degisim: 0.4,
      esik: 0.2,
    },
    {
      donem: "d3",
      yetkinlikId: "iletisim",
      duzey: "program",
      ekipId: null,
      katilimciId: null,
      degerlendirici: "mentor",
      degisim: 0.05,
      esik: 0.2,
    },
    {
      donem: "d3",
      yetkinlikId: "iletisim",
      duzey: "program",
      ekipId: null,
      katilimciId: null,
      degerlendirici: "teammate",
      degisim: null,
      esik: 0.2,
    },
  ],
};

const ISARETLER = guncelIsaretler(GIRDI);
const bul = (yetkinlikId: string, duzey = "program") =>
  ISARETLER.find((i) => i.yetkinlikId === yetkinlikId && i.duzey === duzey)!;

describe("guncelIsaretler", () => {
  it("yalnızca son dönemin işaretleri döner", () => {
    expect(ISARETLER.every((i) => i.donem === "d3")).toBe(true);
  });

  it("kaç ardışık dönemdir sürdüğü sayılır; boşluk sayımı keser", () => {
    expect(bul("iletisim").ardisikDonem).toBe(3);
    expect(bul("problem").ardisikDonem).toBe(1);
    expect(bul("takim").ardisikDonem).toBe(1);
  });

  it("tür değişince sayım yeniden başlar", () => {
    // Atlas · Takım çalışması: d2 geriledi, d3 ilerleme yok → 1.
    const i = ISARETLER.find(
      (x) =>
        x.duzey === "ekip" && x.ekipId === "e1" && x.yetkinlikId === "takim",
    )!;
    expect(i.ardisikDonem).toBe(1);
  });

  it("dönem yoksa boş", () => {
    expect(
      guncelIsaretler({ donemler: [], isaretler: [], kirilim: [] }),
    ).toEqual([]);
  });
});

describe("programListesi", () => {
  it("ilerleme yok ve geriledi listelenir; yalnızca biri gösterilecek şekilde daraltılır", () => {
    expect(programListesi(ISARETLER).map((i) => i.yetkinlikId)).toEqual([
      "takim",
      "iletisim",
      "problem",
    ]);
    expect(
      programListesi(ISARETLER, "geriledi").map((i) => i.yetkinlikId),
    ).toEqual(["takim"]);
    expect(
      programListesi(ISARETLER, "ilerleme_yok").map((i) => i.yetkinlikId),
    ).toEqual(["iletisim", "problem"]);
  });
});

describe("ekipler", () => {
  it("her ekibin ilerleme yok sayısı görünür, ada göre", () => {
    expect(ekipListesi(ISARETLER)).toEqual([
      { ekipId: "e1", ekipAdi: "Atlas", ilerlemeYok: 2, geriledi: 0 },
      { ekipId: "e2", ekipAdi: "Boğaz", ilerlemeYok: 1, geriledi: 0 },
    ]);
  });

  it("ekip seçilince o ekibin işaretli yetkinlikleri görünür", () => {
    expect(
      kisininYaDaEkibinIsaretleri(ISARETLER, {
        duzey: "ekip",
        ekipId: "e1",
      }).map((i) => i.yetkinlikAdi),
    ).toEqual(["İletişim", "Takım çalışması"]);
  });

  it("yetkinlik seçilince o yetkinlikte ilerlemeyen bütün ekipler görünür", () => {
    expect(
      yetkinlikteEkipler(ISARETLER, "iletisim").map((i) => i.ekipAdi),
    ).toEqual(["Atlas", "Boğaz"]);
  });
});

describe("katılımcılar", () => {
  it("katılımcı seçilince işaretli yetkinlikleri görünür", () => {
    expect(
      kisininYaDaEkibinIsaretleri(ISARETLER, {
        duzey: "katilimci",
        katilimciId: "k1",
      }).map((i) => [i.yetkinlikAdi, i.tur]),
    ).toEqual([
      ["İletişim", "ilerleme_yok"],
      ["Takım çalışması", "geriledi"],
    ]);
  });

  it("yetkinlik seçilince ilerlemeyen katılımcılar ekiplerine göre gruplanır", () => {
    expect(
      yetkinlikteKatilimcilar(ISARETLER, "iletisim").map((g) => [
        g.ekipAdi,
        g.katilimcilar.map((k) => k.katilimciAdi),
      ]),
    ).toEqual([
      ["Atlas", ["Can", "Ece"]],
      ["Boğaz", ["Ali"]],
    ]);
  });

  it("birden fazla yetkinlikte ilerlemeyenler sayıya göre sıralanabilir", () => {
    expect(
      katilimciListesi(ISARETLER, "sayi").map((k) => [
        k.katilimciAdi,
        k.yetkinlikSayisi,
      ]),
    ).toEqual([
      ["Ece", 2],
      ["Ali", 1],
      ["Can", 1],
    ]);
  });
});

describe("degerlendiriciKirilimi", () => {
  it("dört tür sabit sırada; eşiğin altında kalan tür ayırt edilir; puanı olmayan boş", () => {
    expect(degerlendiriciKirilimi(GIRDI, bul("iletisim"))).toEqual([
      expect.objectContaining({
        degerlendirici: "self",
        degisim: 0.4,
        esikAltinda: false,
      }),
      expect.objectContaining({
        degerlendirici: "teammate",
        degisim: null,
        esikAltinda: false,
      }),
      expect.objectContaining({
        degerlendirici: "mentor",
        degisim: 0.05,
        esikAltinda: true,
      }),
      expect.objectContaining({
        degerlendirici: "program_team",
        degisim: null,
        esik: null,
      }),
    ]);
  });
});

describe("genelOzet", () => {
  it("yetkinlik, ekip ve katılımcı sayıları; geriledi ayrı", () => {
    const o = genelOzet(ISARETLER);
    expect(o.yetkinlik).toEqual({ ilerlemeYok: 3, geriledi: 1 });
    expect(o.ekip).toEqual({ ilerlemeYok: 2, geriledi: 0 });
    expect(o.katilimci).toEqual({ ilerlemeYok: 3, geriledi: 1 });
    expect(o.duzeyler).toEqual({
      program: { ilerlemeYok: 2, geriledi: 1 },
      ekip: { ilerlemeYok: 3, geriledi: 0 },
      katilimci: { ilerlemeYok: 3, geriledi: 1 },
    });
  });

  it("işaret yoksa her sayı 0", () => {
    expect(genelOzet([]).yetkinlik).toEqual({ ilerlemeYok: 0, geriledi: 0 });
  });
});

describe("karsilastirmaDonemleri", () => {
  // Panelde seçenekler en yeni üstte gelir.
  const SECENEKLER = [{ anahtar: "s3" }, { anahtar: "s2" }, { anahtar: "s1" }];

  it("seçili dönem ve öncekiler, eskiden yeniye", () => {
    expect(karsilastirmaDonemleri(SECENEKLER, "s3")).toEqual([
      "s1",
      "s2",
      "s3",
    ]);
    expect(karsilastirmaDonemleri(SECENEKLER, "s2")).toEqual(["s1", "s2"]);
  });

  it("seçili dönem listede yoksa boş", () => {
    expect(karsilastirmaDonemleri(SECENEKLER, "yok")).toEqual([]);
  });
});
