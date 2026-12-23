import { describe, expect, it } from "vitest";

import {
  ADSIZ_DONEM,
  donemPuanlari,
  donemYetkinlikleri,
  kisiYetkinlikleri,
  ortakDonemler,
  PROFIL_EKSENLERI,
  radarOrani,
} from "./yetkinlik";

const satir = (
  kisi: string,
  donem: string,
  yetkinlikId: number,
  ad: string | null,
  zaman = "2026-12-01T00:00:00Z",
  baslik: string | null = `Dönem ${donem}`,
) => ({
  period_id: donem,
  period_title: baslik,
  participant_id: kisi,
  competency_id: yetkinlikId,
  competency_name: ad,
  source_updated_at: zaman,
});

describe("kisiYetkinlikleri", () => {
  it("kişi ve döneme göre toplar; yetkinlikler 360 sırasıyla, dönemler en yeni önde", () => {
    const { kisiler, gecerli } = kisiYetkinlikleri([
      satir("k1", "d1", 2, "Teknik derinlik"),
      satir("k1", "d1", 1, "İletişim"),
      satir("k1", "d1", 1, "İletişim"),
      satir("k1", "d2", 1, "İletişim", "2026-12-10T00:00:00Z"),
      satir("k2", "d1", 3, "Sahiplik"),
    ]);
    expect(gecerli).toBe(5);
    expect(kisiler.k1!.map((d) => d.id)).toEqual(["d2", "d1"]);
    expect(kisiler.k1![1]!.yetkinlikler).toEqual([
      "İletişim",
      "Teknik derinlik",
    ]);
    expect(kisiler.k2![0]!.yetkinlikler).toEqual(["Sahiplik"]);
  });

  it("deneme yetkinlikleri profil adlarıyla ve sırasıyla; puan kendi yetkinliğinde kalır", () => {
    const { kisiler } = kisiYetkinlikleri(
      [
        "Kendi işin",
        "Ürün kararları",
        "Teknik kararlar",
        "İş ve ekip",
        "Seed: İletişim",
        "Seed: Teknik derinlik",
        "Yeni yetkinlik",
      ].map((ad, i) => ({
        ...satir("k1", "d1", i + 1, ad),
        competency_score: 1 + i * 0.5,
      })),
    );
    expect(kisiler.k1![0]!.yetkinlikler).toEqual([
      ...PROFIL_EKSENLERI,
      "Yeni yetkinlik",
    ]);
    expect(kisiler.k1![0]!.puanlar).toEqual({
      Sahiplik: 1,
      "Problem çözme": 1.5,
      "Geri bildirim": 2,
      "Takım çalışması": 2.5,
      İletişim: 3,
      "Teknik derinlik": 3.5,
      "Yeni yetkinlik": 4,
    });
  });

  it("adı olmayan ya da şemaya uymayan satırı atlar; başlıksız dönem", () => {
    const { kisiler, gecerli } = kisiYetkinlikleri([
      satir("k1", "d1", 1, null),
      { period_id: "d1" },
      satir("k1", "d1", 2, "Sahiplik", undefined, null),
    ]);
    expect(gecerli).toBe(1);
    expect(kisiler.k1![0]).toMatchObject({
      baslik: ADSIZ_DONEM,
      yetkinlikler: ["Sahiplik"],
    });
  });
});

describe("karşılaştırma için birleşik", () => {
  const { kisiler } = kisiYetkinlikleri([
    satir("a", "d1", 1, "İletişim"),
    satir("a", "d1", 2, "Sahiplik"),
    satir("b", "d1", 3, "Geri bildirim"),
    satir("b", "d2", 1, "İletişim", "2026-12-15T00:00:00Z"),
  ]);

  it("dönemler birleşir, en yeni önde", () => {
    expect(ortakDonemler(kisiler, ["a", "b"]).map((d) => d.id)).toEqual([
      "d2",
      "d1",
    ]);
    expect(ortakDonemler(kisiler, ["yok"])).toEqual([]);
  });

  it("seçili dönemin yetkinlikleri birleşir, tekrar etmez", () => {
    expect(donemYetkinlikleri(kisiler, ["a", "b"], "d1")).toEqual([
      "İletişim",
      "Geri bildirim",
      "Sahiplik",
    ]);
  });
});

describe("puan ve sprint dönemi", () => {
  const sprintSatiri = (
    kisi: string,
    donem: string,
    ad: string,
    puan: unknown,
    zaman?: string,
  ) => ({
    ...satir(kisi, donem, 1, ad, zaman),
    period_source: "system",
    sprint_id: 8,
    competency_score: puan,
  });

  it("farklı squad'ların aynı sprintteki dönemleri tek dönemdir, sprintin adını taşır", () => {
    const { kisiler } = kisiYetkinlikleri(
      [
        sprintSatiri("a", "squad1", "İletişim", 3.4),
        sprintSatiri("b", "squad2", "İletişim", "4.10"),
      ],
      new Map([["8", "Sprint 5"]]),
    );
    const donemler = ortakDonemler(kisiler, ["a", "b"]);
    expect(donemler.map((d) => d.baslik)).toEqual(["Sprint 5"]);
    expect(
      ["a", "b"].map((k) =>
        donemPuanlari(kisiler, k, donemler[0]!.id, ["İletişim"]),
      ),
    ).toEqual([[3.4], [4.1]]);
  });

  it("envanter dönemi sprintle birleşmez", () => {
    const { kisiler } = kisiYetkinlikleri([
      sprintSatiri("a", "d1", "İletişim", 3),
      {
        ...sprintSatiri("a", "d2", "İletişim", 5),
        period_source: "end_inventory",
      },
    ]);
    expect(kisiler.a!.map((d) => d.id).sort()).toEqual(["d2", "sprint-8"]);
  });

  it("aynı sprintte ikinci değerlendirme varsa en yeni puan kalır", () => {
    const yeni = sprintSatiri("a", "d2", "İletişim", 4, "2026-12-20T00:00:00Z");
    const eski = sprintSatiri("a", "d1", "İletişim", 2);
    for (const sira of [
      [yeni, eski],
      [eski, yeni],
    ]) {
      const { kisiler } = kisiYetkinlikleri(sira);
      expect(donemPuanlari(kisiler, "a", "sprint-8", ["İletişim"])).toEqual([
        4,
      ]);
    }
  });

  it("puanı olmayan ya da ölçek dışı yetkinlik null kalır, eksen durur", () => {
    const { kisiler } = kisiYetkinlikleri([
      sprintSatiri("a", "d1", "İletişim", null),
      sprintSatiri("a", "d1", "Sahiplik", 7),
    ]);
    expect(
      donemPuanlari(kisiler, "a", "sprint-8", ["İletişim", "Sahiplik"]),
    ).toEqual([null, null]);
    expect(kisiler.a![0]!.yetkinlikler).toHaveLength(2);
    expect(donemPuanlari(kisiler, "yok", "sprint-8", ["İletişim"])).toEqual([
      null,
    ]);
  });

  it("radarda merkez 1, dış halka 5", () => {
    expect([1, 3, 5].map(radarOrani)).toEqual([0, 0.5, 1]);
  });
});
