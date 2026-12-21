import { describe, expect, it } from "vitest";

import {
  ekipListesiGirdisiniKur as girdiyiKur,
  type EkipListesiHamVerisi as HamVeri,
} from "./ekip-listesi-girdisi";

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
    {
      id: 11,
      iteration_id: 1,
      name: "Sprint 6",
      starts_on: "2026-12-07",
      ends_on: "2026-12-13",
    },
  ],
  sprintListeleri: [
    { list_id: "L10", sprint_id: 10 },
    { list_id: "L-eslesmemis", sprint_id: null },
  ],
  gorevler: [
    gorev("U-1", { team: "izleme", sprint_list_id: "L10" }),
    gorev("A-1", {
      team: "izleme",
      sprint_list_id: "L10",
      parent_task_id: "U-1",
      status_name: null,
      due_date: null,
    }),
    gorev("G-1", { team: "gunluk", sprint_list_id: "L-eslesmemis" }),
    gorev("G-2", { team: "gunluk", sprint_list_id: "L-bilinmeyen" }),
    gorev("X-1", { team: null, sprint_list_id: "L10" }),
    gorev("M-1", { team: "marketplace", sprint_list_id: null }),
    // T-0.8: sprint listesi yok, sprint görevin kendi sprint_id'sinden geliyor
    gorev("T-1", { team: "marketplace", sprint_id: 10 }),
    // sprint_id listeden önce gelir
    gorev("T-2", { team: "gunluk", sprint_list_id: "L10", sprint_id: 11 }),
  ],
};

function gorev(
  id: string,
  digerleri: Partial<HamVeri["gorevler"][number]>,
): HamVeri["gorevler"][number] {
  return {
    source_record_id: id,
    name: `${id} başlığı`,
    parent_task_id: null,
    status_name: "in progress",
    due_date: "2026-12-10",
    team: null,
    sprint_list_id: null,
    ...digerleri,
  };
}

describe("girdiyiKur", () => {
  const girdi = girdiyiKur(ham, "2026-12-06", "2026-12-06T09:00:00Z");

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
      {
        id: 11,
        programId: 1,
        ad: "Sprint 6",
        baslangic: "2026-12-07",
        bitis: "2026-12-13",
      },
    ]);
    expect(girdi.bugun).toBe("2026-12-06");
  });

  it("uygulaması olmayan squad ekip sayılmıyor", () => {
    expect(girdi.ekipler).toEqual([
      { anahtar: "izleme", ad: "Program İzleme" },
    ]);
  });

  it("aynı ekip × sprint bir kez; sprint_id'si de listesi de olmayan görev atlanıyor", () => {
    expect(girdi.ekipSprintleri).toEqual([
      { ekip: "izleme", sprintId: 10 },
      { ekip: "marketplace", sprintId: 10 },
      { ekip: "gunluk", sprintId: 11 },
    ]);
  });

  it("sprinte eşlenmiş görevler kart oluyor; üst görevi olan alt görev, boş durum boş metin", () => {
    expect(girdi.kartlar).toEqual([
      {
        id: "U-1",
        tur: "us",
        durum: "in progress",
        hedefTarih: "2026-12-10",
        kapanisZamani: null,
        ekip: "izleme",
        sprintId: 10,
        baslik: "U-1 başlığı",
      },
      {
        id: "A-1",
        tur: "alt_gorev",
        durum: "",
        hedefTarih: null,
        kapanisZamani: null,
        ekip: "izleme",
        sprintId: 10,
        baslik: "A-1 başlığı",
      },
      {
        id: "T-1",
        tur: "us",
        durum: "in progress",
        hedefTarih: "2026-12-10",
        kapanisZamani: null,
        ekip: "marketplace",
        sprintId: 10,
        baslik: "T-1 başlığı",
      },
      {
        id: "T-2",
        tur: "us",
        durum: "in progress",
        hedefTarih: "2026-12-10",
        kapanisZamani: null,
        ekip: "gunluk",
        sprintId: 11,
        baslik: "T-2 başlığı",
      },
    ]);
    expect(girdi.simdi).toBe("2026-12-06T09:00:00Z");
  });
});
