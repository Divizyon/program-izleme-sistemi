import { describe, expect, it } from "vitest";

import {
  guncelProgram,
  guncelProgramDonemi,
  haftaGunu,
  kapanmisSprintSec,
  iterasyondanProgram,
  programDonemleri,
  programinSprintleri,
  programEtkinlikleri,
  programKapsami,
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

describe("program kapsamı: bitişik dönem zinciri (T-1.1)", () => {
  // Dev'deki takvim (10 Aralık): beş gerçek iterasyon ve iki seed iterasyon.
  const DEV = [
    {
      id: 1,
      name: "Seed İterasyon 1",
      starts_on: "2026-10-26",
      ends_on: "2026-12-04",
    },
    {
      id: 3,
      name: "İterasyon 1",
      starts_on: "2026-11-19",
      ends_on: "2026-11-24",
    },
    {
      id: 4,
      name: "İterasyon 2",
      starts_on: "2026-11-25",
      ends_on: "2026-11-29",
    },
    {
      id: 5,
      name: "İterasyon 3",
      starts_on: "2026-11-30",
      ends_on: "2026-12-06",
    },
    {
      id: 2,
      name: "Seed İterasyon 2",
      starts_on: "2026-12-07",
      ends_on: "2026-12-11",
    },
    {
      id: 6,
      name: "İterasyon 4",
      starts_on: "2026-12-07",
      ends_on: "2026-12-13",
    },
    {
      id: 7,
      name: "İterasyon 5",
      starts_on: "2026-12-14",
      ends_on: "2026-12-18",
    },
  ].map(iterasyondanProgram);

  it("bugünkü dönemden geriye ve ileriye bitişik dönemleri toplar; seed girmez", () => {
    const k = programKapsami(DEV, "2026-12-10")!;
    expect(k.guncel.id).toBe(6);
    expect(k.donemler.map((p) => p.id)).toEqual([3, 4, 5, 6, 7]);
    expect([...k.kimlikler].sort()).toEqual([3, 4, 5, 6, 7]);
    expect(k.baslangic).toBe("2026-11-19");
    expect(k.bitis).toBe("2026-12-18");
  });

  it("program dönemi: anahtar zincirin ilk iterasyonu (E6-T09)", () => {
    const p = guncelProgramDonemi(DEV, "2026-12-10")!;
    expect(p.anahtar).toBe(3);
    expect(p.donemler.map((d) => d.id)).toEqual([3, 4, 5, 6, 7]);
    expect(p.bitis).toBe("2026-12-18");
    // Programın ortasında ya da sonunda da aynı anahtar.
    expect(guncelProgramDonemi(DEV, "2026-12-18")!.anahtar).toBe(3);
    expect(guncelProgramDonemi([], "2026-12-10")).toBeNull();
  });

  it("bütün program dönemleri: gerçek zincir bir kez, seed ayrı; yeniden eskiye", () => {
    const liste = programDonemleri([...DEV].reverse(), "2026-12-10");
    // Seed İterasyon 2, İterasyon 3'e bitişik olduğu için zinciri 3'ten başlar;
    // aynı anahtar gerçek programındır, seed zinciri ayrıca listelenmez.
    expect(liste.map((p) => p.anahtar)).toEqual([3, 1]);
    expect(liste[0].donemler.map((d) => d.id)).toEqual([3, 4, 5, 6, 7]);
    expect(liste[1].donemler.map((d) => d.id)).toEqual([1]);
    expect(programDonemleri([], "2026-12-10")).toEqual([]);
  });

  it("geçmiş program da ayrı dönem olarak listelenir", () => {
    const liste = programDonemleri(
      [
        { id: 1, ad: "A", baslangic: "2026-01-01", bitis: "2026-01-31" },
        { id: 2, ad: "B", baslangic: "2026-02-01", bitis: "2026-02-28" },
        { id: 3, ad: "C", baslangic: "2026-11-01", bitis: "2026-11-30" },
      ],
      "2026-11-10",
    );
    expect(liste.map((p) => [p.anahtar, p.baslangic, p.bitis])).toEqual([
      [3, "2026-11-01", "2026-11-30"],
      [1, "2026-01-01", "2026-02-28"],
    ]);
  });

  it("sıra ve gün fark etmeksizin aynı zincir", () => {
    for (const gun of ["2026-11-19", "2026-11-27", "2026-12-18"]) {
      const k = programKapsami([...DEV].reverse(), gun)!;
      expect(k.baslangic).toBe("2026-11-19");
      expect(k.bitis).toBe("2026-12-18");
      expect(k.kimlikler.has(1)).toBe(false);
      expect(k.kimlikler.has(2)).toBe(false);
    }
  });

  it("boşluk zinciri keser", () => {
    const k = programKapsami(
      [
        { id: 1, ad: "A", baslangic: "2026-11-01", bitis: "2026-11-10" },
        { id: 2, ad: "B", baslangic: "2026-11-12", bitis: "2026-11-20" },
        { id: 3, ad: "C", baslangic: "2026-11-21", bitis: "2026-11-30" },
      ],
      "2026-11-25",
    )!;
    expect(k.donemler.map((p) => p.id)).toEqual([2, 3]);
    expect(k.baslangic).toBe("2026-11-12");
  });

  it("ay ve yıl sınırında bitişikliği doğru sayar", () => {
    const k = programKapsami(
      [
        { id: 1, ad: "A", baslangic: "2026-12-20", bitis: "2026-12-31" },
        { id: 2, ad: "B", baslangic: "2027-01-01", bitis: "2027-01-15" },
      ],
      "2027-01-05",
    )!;
    expect(k.donemler.map((p) => p.id)).toEqual([1, 2]);
  });

  it("tek dönem ve program yok", () => {
    const k = programKapsami(PROGRAMLAR, "2026-12-10")!;
    expect(k.donemler.map((p) => p.id)).toEqual([2]);
    expect(k.baslangic).toBe("2026-11-01");
    expect(programKapsami(PROGRAMLAR, "2025-01-01")).toBeNull();
    expect(programKapsami([], "2026-12-10")).toBeNull();
  });

  it("programın etkinlikleri: zincirdeki iterasyonlar; seed ve iterasyonsuz değil", () => {
    const k = programKapsami(DEV, "2026-12-10");
    const olaylar = [
      { id: 1, iteration_id: 3 },
      { id: 2, iteration_id: 7 },
      { id: 3, iteration_id: 2 },
      { id: 4, iteration_id: 1 },
      { id: 5, iteration_id: null },
    ];
    expect([...programEtkinlikleri(k, olaylar)]).toEqual(["1", "2"]);
    expect(programEtkinlikleri(null, olaylar).size).toBe(0);
  });
});
