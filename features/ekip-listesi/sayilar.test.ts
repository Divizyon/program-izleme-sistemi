import { describe, expect, it } from "vitest";

import { type EkipKarti, type EkipListesiGirdisi } from "./liste";
import { listeSayilari } from "./sayilar";

function kart(
  id: string,
  durum: string,
  ek: Partial<EkipKarti> = {},
): EkipKarti {
  return {
    id,
    baslik: `Kart ${id}`,
    tur: "us",
    durum,
    hedefTarih: "2026-12-10",
    kapanisZamani: durum === "closed" ? "2026-12-08T10:00:00Z" : null,
    ekip: "izleme",
    sprintId: 10,
    ...ek,
  };
}

function girdi(kartlar: EkipKarti[]): EkipListesiGirdisi {
  return {
    programlar: [
      { id: 1, ad: "Program 1", baslangic: "2026-12-01", bitis: "2026-12-31" },
    ],
    ekipler: [
      { anahtar: "izleme", ad: "Program İzleme" },
      { anahtar: "gunluk", ad: "Günlük" },
    ],
    sprintler: [
      {
        id: 10,
        programId: 1,
        ad: "Sprint 1",
        baslangic: "2026-12-01",
        bitis: "2026-12-14",
      },
      {
        id: 11,
        programId: 1,
        ad: "Sprint 2",
        baslangic: "2026-12-15",
        bitis: "2026-12-28",
      },
    ],
    ekipSprintleri: [
      { ekip: "izleme", sprintId: 10 },
      { ekip: "gunluk", sprintId: 10 },
    ],
    kartlar,
    bugun: "2026-12-09",
    simdi: "2026-12-09T10:00:00Z",
  };
}

describe("listeSayilari (T-60.1, AC-60.2, AC-60.3)", () => {
  const kartlar = [
    kart("US-1", "closed"),
    kart("US-2", "closed"),
    kart("US-3", "in progress"),
    kart("US-4", "open"),
    kart("US-5", "open"),
    kart("US-6", "closed", { sprintId: 11 }),
    kart("US-7", "open", { ekip: "gunluk" }),
  ];

  it("yalnızca ekip seçilince ekibin aktif sprintindeki iki sayıyı verir", () => {
    expect(listeSayilari(girdi(kartlar), 1, "izleme")).toEqual({
      tamamlanan: 2,
      bekleyen: 3,
    });
  });

  it("sprint ve ekip birlikte seçilince yalnızca o sprintin kartlarını sayar", () => {
    const g = girdi(kartlar);
    expect(
      listeSayilari(g, 1, "izleme", { tur: "sprint", sprint: g.sprintler[1] }),
    ).toEqual({ tamamlanan: 1, bekleyen: 0 });
  });

  it("eşleşen kart yoksa iki sayı da 0 olur", () => {
    const g = girdi(kartlar);
    expect(
      listeSayilari(g, 1, "gunluk", { tur: "sprint", sprint: g.sprintler[1] }),
    ).toEqual({ tamamlanan: 0, bekleyen: 0 });
  });

  it("ekibin aktif sprinti yoksa iki sayı da 0 olur", () => {
    const g = { ...girdi(kartlar), bugun: "2027-03-01" };
    expect(listeSayilari(g, 1, "izleme")).toEqual({
      tamamlanan: 0,
      bekleyen: 0,
    });
  });

  it("ekip programda yoksa null döner", () => {
    expect(listeSayilari(girdi(kartlar), 1, "yok")).toBeNull();
  });
});
