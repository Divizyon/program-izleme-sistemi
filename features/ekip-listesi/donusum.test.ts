import { describe, expect, it } from "vitest";

import { girdiyiKur, type HamVeri } from "./donusum";

const ham: HamVeri = {
  iterasyonlar: [
    { id: 1, name: "2026 Güz", starts_on: "2026-09-01", ends_on: "2026-12-31" },
  ],
  squadlar: [
    { app_id: "izleme", name: "Program İzleme" },
    { app_id: null, name: "Uygulaması olmayan squad" },
  ],
  sprintler: [
    {
      id: 10,
      iteration_id: 1,
      name: "Sprint 5",
      starts_on: "2026-11-23",
      ends_on: "2026-12-06",
    },
  ],
  sprintListeleri: [
    { list_id: "L10", sprint_id: 10 },
    { list_id: "L-eslesmemis", sprint_id: null },
  ],
  gorevler: [
    { team: "izleme", sprint_list_id: "L10" },
    { team: "izleme", sprint_list_id: "L10" },
    { team: "gunluk", sprint_list_id: "L-eslesmemis" },
    { team: "gunluk", sprint_list_id: "L-bilinmeyen" },
    { team: null, sprint_list_id: "L10" },
    { team: "marketplace", sprint_list_id: null },
  ],
};

describe("girdiyiKur", () => {
  const girdi = girdiyiKur(ham, "2026-12-06");

  it("programlar, sprintler ve bugün aynen taşınıyor", () => {
    expect(girdi.programlar).toEqual([
      { id: 1, ad: "2026 Güz", baslangic: "2026-09-01", bitis: "2026-12-31" },
    ]);
    expect(girdi.sprintler).toEqual([
      {
        id: 10,
        programId: 1,
        ad: "Sprint 5",
        baslangic: "2026-11-23",
        bitis: "2026-12-06",
      },
    ]);
    expect(girdi.bugun).toBe("2026-12-06");
  });

  it("uygulaması olmayan squad ekip sayılmıyor", () => {
    expect(girdi.ekipler).toEqual([
      { anahtar: "izleme", ad: "Program İzleme" },
    ]);
  });

  it("aynı ekip × sprint bir kez; eşleşmemiş, bilinmeyen ya da eksik alanlı görev atlanıyor", () => {
    expect(girdi.ekipSprintleri).toEqual([{ ekip: "izleme", sprintId: 10 }]);
  });
});
