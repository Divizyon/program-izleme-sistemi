import { describe, expect, it } from "vitest";

import {
  guncelProgram,
  haftaGunu,
  kapanmisSprintSec,
  programinSprintleri,
  sonrakiSprint,
  sprintSec,
  type Sprint,
} from "./program-secimi";

const PROGRAMLAR = [
  { id: 1, ad: "Eski", baslangic: "2026-01-01", bitis: "2026-06-30" },
  { id: 2, ad: "Güz", baslangic: "2026-11-01", bitis: "2027-02-28" },
];
const SPRINTLER: Sprint[] = [
  {
    id: 7,
    programId: 2,
    ad: "Sprint 2",
    baslangic: "2026-12-14",
    bitis: "2026-12-27",
  },
  {
    id: 6,
    programId: 2,
    ad: "Sprint 1",
    baslangic: "2026-11-30",
    bitis: "2026-12-13",
  },
  {
    id: 3,
    programId: 1,
    ad: "Eski",
    baslangic: "2026-02-01",
    bitis: "2026-02-14",
  },
];

describe("seçimler", () => {
  it("bugünü kapsayan program; yoksa en son başlayan", () => {
    expect(guncelProgram(PROGRAMLAR, "2026-12-10")?.id).toBe(2);
    expect(guncelProgram(PROGRAMLAR, "2026-08-01")?.id).toBe(1);
    expect(guncelProgram(PROGRAMLAR, "2025-01-01")).toBeNull();
  });

  it("aynı gün başlayan programlarda bitişi geç olan, sonra kimliği büyük olan", () => {
    // Dev'deki durum: Seed İterasyon 2 (7–11 Ara) ve İterasyon 4 (7–13 Ara).
    const ikisi = [
      {
        id: 2,
        ad: "Seed İterasyon 2",
        baslangic: "2026-12-07",
        bitis: "2026-12-11",
      },
      {
        id: 6,
        ad: "İterasyon 4",
        baslangic: "2026-12-07",
        bitis: "2026-12-13",
      },
    ];
    expect(guncelProgram(ikisi, "2026-12-10")?.id).toBe(6);
    expect(guncelProgram([...ikisi].reverse(), "2026-12-10")?.id).toBe(6);
    const ayni = [
      { id: 3, ad: "A", baslangic: "2026-12-07", bitis: "2026-12-13" },
      { id: 9, ad: "B", baslangic: "2026-12-07", bitis: "2026-12-13" },
    ];
    expect(guncelProgram(ayni, "2026-12-10")?.id).toBe(9);
  });

  it("programın sprintleri sıralı; başka programınki yok", () => {
    expect(programinSprintleri(SPRINTLER, 2).map((s) => s.id)).toEqual([6, 7]);
  });

  it("adresteki sprint geçerliyse o; değilse bugünü kapsayan; yoksa null", () => {
    const program = programinSprintleri(SPRINTLER, 2);
    expect(sprintSec(program, "7", "2026-12-10")?.id).toBe(7);
    expect(sprintSec(program, "3", "2026-12-10")?.id).toBe(6);
    expect(sprintSec(program, undefined, "2026-12-10")?.id).toBe(6);
    expect(sprintSec(program, "abc", "2027-01-30")).toBeNull();
  });

  it("hafta günü adresten; bozuksa bugün", () => {
    expect(haftaGunu("2026-12-03", "2026-12-10")).toBe("2026-12-03");
    expect(haftaGunu("3 Aralık", "2026-12-10")).toBe("2026-12-10");
    expect(haftaGunu(["2026-12-01", "x"], "2026-12-10")).toBe("2026-12-01");
  });
});

describe("kapanmış sprint (T-45.2)", () => {
  const program = programinSprintleri(SPRINTLER, 2);

  it("bitişi bugünden önce olanlar; varsayılan son kapanan", () => {
    const sonuc = kapanmisSprintSec(program, undefined, "2026-12-20");
    expect(sonuc.kapanmislar.map((s) => s.id)).toEqual([6]);
    expect(sonuc.secili?.id).toBe(6);
  });

  it("kapanmamış sprint seçilemez; hiç kapanan yoksa null", () => {
    expect(kapanmisSprintSec(program, "7", "2026-12-20").secili?.id).toBe(6);
    expect(
      kapanmisSprintSec(program, undefined, "2026-12-10").secili,
    ).toBeNull();
  });

  it("sonraki sprint başlangıca göre", () => {
    expect(sonrakiSprint(program, program[0]!)?.id).toBe(7);
    expect(sonrakiSprint(program, program[1]!)).toBeNull();
  });
});
