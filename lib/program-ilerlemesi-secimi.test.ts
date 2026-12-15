import { describe, expect, it } from "vitest";

import {
  aktifEkipler,
  type Ekip,
  type EkipUyeligi,
  programIlerlemesi,
  type ProgramIlerlemesiGirdisi,
  sprintMetni,
} from "./program-ilerlemesi-secimi";

const ekipler: Ekip[] = [
  { id: 1, uygulama: "program-izleme", ad: "Program İzleme" },
  { id: 2, uygulama: "dijital-gunluk", ad: "Dijital Günlük" },
  { id: 3, uygulama: null, ad: "Çırak" },
  { id: 4, uygulama: "marketplace", ad: "Marketplace" },
];

const uye = (
  ekipId: number,
  giris: string,
  cikis: string | null = null,
): EkipUyeligi => ({ ekipId, giris, cikis });

function girdi(
  degisiklik: Partial<ProgramIlerlemesiGirdisi> = {},
): ProgramIlerlemesiGirdisi {
  return {
    programlar: [
      {
        id: 10,
        name: "1. dönem",
        starts_on: "2026-11-19",
        ends_on: "2026-12-18",
      },
      {
        id: 11,
        name: "2. dönem",
        starts_on: "2026-12-19",
        ends_on: "2027-01-31",
      },
      // Bitişik olmayan seed dönemi programa girmez.
      { id: 99, name: "Seed", starts_on: "2026-10-01", ends_on: "2026-10-10" },
    ],
    sprintler: [
      {
        id: 2,
        programId: 10,
        ad: "Sprint 2",
        baslangic: "2026-12-03",
        bitis: "2026-12-16",
      },
      {
        id: 1,
        programId: 10,
        ad: "Sprint 1",
        baslangic: "2026-11-19",
        bitis: "2026-12-02",
      },
      {
        id: 3,
        programId: 11,
        ad: "Sprint 3",
        baslangic: "2026-12-19",
        bitis: "2027-01-01",
      },
      {
        id: 90,
        programId: 99,
        ad: "Seed Sprint",
        baslangic: "2026-10-01",
        bitis: "2026-10-10",
      },
    ],
    ekipler,
    uyelikler: [
      uye(1, "2026-11-19"),
      uye(2, "2026-11-19"),
      // Çırak: Sprint 1 içinde ayrıldı (left_on günü artık ekipte değil).
      uye(3, "2026-11-19", "2026-11-25"),
      // Marketplace: üyeleri 3. sprintte geliyor.
      uye(4, "2026-12-20"),
    ],
    bugun: "2026-12-12",
    ...degisiklik,
  };
}

describe("aktifEkipler", () => {
  it("aralığın en az bir gününde aktif üyesi olan ekipler, Türkçe alfabeyle sıralı", () => {
    expect(
      aktifEkipler(ekipler, girdi().uyelikler, "2026-11-19", "2026-12-02").map(
        (e) => e.ad,
      ),
    ).toEqual(["Çırak", "Dijital Günlük", "Program İzleme"]);
  });

  it("ayrılış günü ekipte sayılmaz", () => {
    const uyelikler = [uye(3, "2026-11-19", "2026-11-25")];
    expect(
      aktifEkipler(ekipler, uyelikler, "2026-11-25", "2026-11-25"),
    ).toEqual([]);
    expect(
      aktifEkipler(ekipler, uyelikler, "2026-11-24", "2026-11-24"),
    ).toHaveLength(1);
  });

  it("giriş ve çıkışı aynı gün olan üyelik ekibi aktif yapmaz", () => {
    const uyelikler = [uye(1, "2026-12-05", "2026-12-05")];
    expect(
      aktifEkipler(ekipler, uyelikler, "2026-12-01", "2026-12-10"),
    ).toEqual([]);
  });

  it("aynı ekibin birden çok üyesi ekibi bir kez gösterir", () => {
    const uyelikler = [uye(1, "2026-11-19"), uye(1, "2026-11-20")];
    expect(
      aktifEkipler(ekipler, uyelikler, "2026-12-01", "2026-12-01"),
    ).toEqual([{ id: 1, uygulama: "program-izleme", ad: "Program İzleme" }]);
  });

  it("üyesi olmayan ekip görünmez", () => {
    expect(aktifEkipler(ekipler, [], "2026-12-01", "2026-12-31")).toEqual([]);
  });
});

describe("programIlerlemesi", () => {
  it("varsayılan: bugünü kapsayan sprint seçili, aktif ekipler listede", () => {
    const sonuc = programIlerlemesi(girdi(), undefined);
    expect(sonuc.programVar).toBe(true);
    expect(sonuc.sprint?.id).toBe(2);
    expect(sonuc.aktifSprintMi).toBe(true);
    expect(sonuc.satirlar.map((e) => e.ad)).toEqual([
      "Dijital Günlük",
      "Program İzleme",
    ]);
  });

  it("sprint seçenekleri programın bitişik dönemlerinden, başlangıca göre sıralı", () => {
    const sonuc = programIlerlemesi(girdi(), undefined);
    expect(sonuc.sprintler.map((s) => s.id)).toEqual([1, 2, 3]);
  });

  it("sprint değişince liste o sprintin aktif ekipleriyle güncellenir", () => {
    const birinci = programIlerlemesi(girdi(), "1");
    expect(birinci.sprint?.id).toBe(1);
    expect(birinci.aktifSprintMi).toBe(false);
    expect(birinci.satirlar.map((e) => e.ad)).toEqual([
      "Çırak",
      "Dijital Günlük",
      "Program İzleme",
    ]);

    const ucuncu = programIlerlemesi(girdi(), "3");
    expect(ucuncu.satirlar.map((e) => e.ad)).toEqual([
      "Dijital Günlük",
      "Marketplace",
      "Program İzleme",
    ]);
  });

  it("programda olmayan ya da geçersiz sprint varsayılana düşer", () => {
    expect(programIlerlemesi(girdi(), "90").sprint?.id).toBe(2);
    expect(programIlerlemesi(girdi(), "abc").sprint?.id).toBe(2);
    expect(programIlerlemesi(girdi(), ["1", "3"]).sprint?.id).toBe(1);
  });

  it("aktif sprint yoksa sprint seçili değil; bugün aktif ekipler görünür", () => {
    const sonuc = programIlerlemesi(girdi({ bugun: "2026-12-17" }), undefined);
    expect(sonuc.sprint).toBeNull();
    expect(sonuc.aktifSprintMi).toBe(false);
    expect(sonuc.satirlar.map((e) => e.ad)).toEqual([
      "Dijital Günlük",
      "Program İzleme",
    ]);
  });

  it("aktif ekip yoksa liste boş (ekran boş durum mesajı gösterir)", () => {
    const sonuc = programIlerlemesi(girdi({ uyelikler: [] }), undefined);
    expect(sonuc.programVar).toBe(true);
    expect(sonuc.satirlar).toEqual([]);
  });

  it("program yoksa programVar false", () => {
    const sonuc = programIlerlemesi(girdi({ programlar: [] }), undefined);
    expect(sonuc).toEqual({
      programVar: false,
      sprintler: [],
      sprint: null,
      aktifSprintMi: false,
      satirlar: [],
    });
  });
});

describe("sprintMetni", () => {
  it("ad ve tarih aralığı", () => {
    expect(
      sprintMetni({
        id: 2,
        programId: 10,
        ad: "Sprint 2",
        baslangic: "2026-12-03",
        bitis: "2026-12-16",
      }),
    ).toBe("Sprint 2 · 3 Aralık 2026 – 16 Aralık 2026");
  });
});
