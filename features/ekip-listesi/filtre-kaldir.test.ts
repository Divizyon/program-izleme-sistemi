import { describe, expect, it } from "vitest";

import { filtreKaldirmaAdresleri } from "./filtre-kaldir";

describe("filtreKaldirmaAdresleri (T-60.1, AC-60.4)", () => {
  it("ekip kaldırılınca seçili sprint korunur, aynı listede kalınır (bütün ekipler)", () => {
    expect(
      filtreKaldirmaAdresleri({
        sekme: "tamamlanan",
        programId: 2,
        ekip: "izleme",
        sprintId: 10,
      }).ekipKaldir,
    ).toBe("/program/tamamlanan?program=2&sprint=10");
  });

  it("sprint kaldırılınca seçili ekip korunur, aynı listede kalınır", () => {
    const g = { programId: 2, ekip: "izleme", sprintId: 10 };
    expect(
      filtreKaldirmaAdresleri({ sekme: "tamamlanan", ...g }).sprintKaldir,
    ).toBe("/program/tamamlanan?program=2&ekip=izleme");
    expect(
      filtreKaldirmaAdresleri({ sekme: "bekleyen", ...g }).sprintKaldir,
    ).toBe("/program/bekleyen?program=2&ekip=izleme");
  });

  it("ikisi de temizlenince aynı listede aktif sprint · bütün ekipler görünür", () => {
    expect(
      filtreKaldirmaAdresleri({
        sekme: "bekleyen",
        programId: 2,
        ekip: "izleme",
        sprintId: 10,
      }).temizle,
    ).toBe("/program/bekleyen?program=2");
  });

  it("yalnızca ekip seçiliyse ekip kaldırma aynı listenin varsayılan görünümüne döner", () => {
    expect(
      filtreKaldirmaAdresleri({
        sekme: "tamamlanan",
        programId: 2,
        ekip: "gunluk",
        sprintId: null,
      }).ekipKaldir,
    ).toBe("/program/tamamlanan?program=2");
  });

  it("program yoksa parametre eklemez", () => {
    expect(
      filtreKaldirmaAdresleri({
        sekme: "tamamlanan",
        programId: null,
        ekip: undefined,
        sprintId: null,
      }),
    ).toEqual({
      ekipKaldir: "/program/tamamlanan",
      sprintKaldir: "/program/tamamlanan",
      temizle: "/program/tamamlanan",
    });
  });

  it("ekip anahtarındaki özel karakterleri adreste kaçırır", () => {
    expect(
      filtreKaldirmaAdresleri({
        sekme: "tamamlanan",
        programId: 1,
        ekip: "360 değerlendirme",
        sprintId: 10,
      }).sprintKaldir,
    ).toBe("/program/tamamlanan?program=1&ekip=360+de%C4%9Ferlendirme");
  });
});
