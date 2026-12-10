import { describe, expect, it } from "vitest";

import type { EtkinlikKaydi, KayitDurumu } from "./devam";
import { sprintBazliDevam, type SprintDevamGirdisi } from "./sprint-devam";

// Sprintler 1: 19–24 Kasım, 2: 25–29 Kasım, 3: 30 Kasım–6 Aralık,
// 4: 7–13 Aralık, 5: 14–18 Aralık (dev takvimi).
const SPRINTLER = [
  { id: 6, ad: "Sprint 3", baslangic: "2026-11-30", bitis: "2026-12-06" },
  { id: 4, ad: "Sprint 1", baslangic: "2026-11-19", bitis: "2026-11-24" },
  { id: 5, ad: "Sprint 2", baslangic: "2026-11-25", bitis: "2026-11-29" },
  { id: 7, ad: "Sprint 4", baslangic: "2026-12-07", bitis: "2026-12-13" },
  { id: 8, ad: "Sprint 5", baslangic: "2026-12-14", bitis: "2026-12-18" },
];

// Her sprintte iki etkinlik.
const ETKINLIKLER = [
  ["E1", "2026-11-19"],
  ["E2", "2026-11-20"],
  ["E3", "2026-11-26"],
  ["E4", "2026-11-27"],
  ["E5", "2026-12-01"],
  ["E6", "2026-12-03"],
  ["E7", "2026-12-08"],
  ["E8", "2026-12-11"],
].map(([id, gun]) => ({ id, gun, senkronBasarili: true }));

function kayit(
  katilimciId: string,
  durumlar: Record<string, KayitDurumu>,
): EtkinlikKaydi[] {
  return Object.entries(durumlar).map(([etkinlikId, durum]) => ({
    katilimciId,
    etkinlikId,
    durum,
  }));
}

const girdi = (bugun: string, ek: Partial<SprintDevamGirdisi> = {}) => ({
  programBaslangic: "2026-11-19",
  bugun,
  katilimcilar: [
    { id: "a", aktif: true, baslangic: "2026-11-19" },
    { id: "b", aktif: true, baslangic: "2026-11-19" },
  ],
  etkinlikler: ETKINLIKLER,
  kayitlar: [
    // Sprint 1: 4/4, Sprint 2: 2/4, Sprint 3: 3/4, Sprint 4: 1/4 (E8 gelmedi).
    ...kayit("a", {
      E1: "attended",
      E2: "attended",
      E3: "attended",
      E5: "attended",
      E6: "online",
      E7: "attended",
    }),
    ...kayit("b", {
      E1: "attended",
      E2: "attended",
      E4: "attended",
      E6: "attended",
    }),
  ],
  sprintler: SPRINTLER,
  ...ek,
});

describe("sprintBazliDevam (T-34.1)", () => {
  it("her sprint için ortalama; sıra başlangıç tarihine göre; başlamamış sprint yok", () => {
    const n = sprintBazliDevam(girdi("2026-12-10"));
    expect(n.map((x) => [x.no, x.ad, x.oran])).toEqual([
      [1, "Sprint 1", 100],
      [2, "Sprint 2", 50],
      [3, "Sprint 3", 75],
      [4, "Sprint 4", 50],
    ]);
  });

  it("sprint tarihleri Ortak Veri'yle aynı", () => {
    const n = sprintBazliDevam(girdi("2026-12-10"));
    expect(n.map((x) => [x.id, x.baslangic, x.bitis])).toEqual([
      [4, "2026-11-19", "2026-11-24"],
      [5, "2026-11-25", "2026-11-29"],
      [6, "2026-11-30", "2026-12-06"],
      [7, "2026-12-07", "2026-12-13"],
    ]);
  });

  it("ilk sprintte değişim yok (—); sonrakiler önceki sprinte göre puan", () => {
    const n = sprintBazliDevam(girdi("2026-12-10"));
    expect(n.map((x) => x.degisim)).toEqual([
      null,
      { puan: -50, yon: "dusus" },
      { puan: 25, yon: "artis" },
      { puan: -25, yon: "dusus" },
    ]);
  });

  it("bugünü içeren sprint devam ediyor; gerçekleşmemiş etkinlik sayılmıyor", () => {
    const n = sprintBazliDevam(girdi("2026-12-10"));
    expect(n.at(-1)).toMatchObject({ devamEdiyor: true, payda: 2 });
    expect(n.slice(0, -1).every((x) => !x.devamEdiyor)).toBe(true);
  });

  it("etkinliği olmayan sprintin oranı yok ve değişimi —", () => {
    const n = sprintBazliDevam(
      girdi("2026-12-10", {
        etkinlikler: ETKINLIKLER.filter((e) => !["E3", "E4"].includes(e.id)),
      }),
    );
    expect(n[1]).toMatchObject({ oran: null, degisim: null });
    expect(n[2].degisim).toBeNull();
  });

  it("sprint yoksa boş", () => {
    expect(sprintBazliDevam(girdi("2026-12-10", { sprintler: [] }))).toEqual(
      [],
    );
  });
});
