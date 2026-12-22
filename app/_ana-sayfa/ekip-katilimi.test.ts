import { describe, expect, it } from "vitest";

import type { EkipHaftalikGirdisi } from "@/lib/ekip-haftalik-devam";

import { ekipKatilimiModeli, programKatilimModelleri } from "./ekip-katilimi";

// Program 30 Kasım Pazartesi; bugün 9 Aralık Çarşamba (2. hafta sürüyor).
const e = (id: string, gun: string) => ({ id, gun, senkronBasarili: true });
const k = (katilimciId: string, etkinlikId: string, var_: boolean) => ({
  katilimciId,
  etkinlikId,
  durum: var_ ? ("attended" as const) : ("absent" as const),
});

const GIRDI: EkipHaftalikGirdisi = {
  programBaslangic: "2026-11-30",
  bugun: "2026-12-09",
  ekipler: [
    { id: "1", ad: "Ekip A" },
    { id: "2", ad: "Ekip B" },
    { id: "3", ad: "Boş Ekip" },
  ],
  uyelikler: [
    { ekipId: "1", katilimciId: "a", giris: "2026-11-30", cikis: null },
    { ekipId: "2", katilimciId: "b", giris: "2026-11-30", cikis: null },
  ],
  etkinlikler: [e("1", "2026-12-01"), e("2", "2026-12-08")],
  kayitlar: [
    k("a", "1", true),
    k("a", "2", true),
    k("b", "1", false),
    k("b", "2", true),
  ],
};

describe("ekipKatilimiModeli", () => {
  const m = ekipKatilimiModeli({
    ...GIRDI,
    sprintler: [
      { ad: "Sprint 2", baslangic: "2026-12-07", bitis: "2026-12-13" },
      { ad: "Sprint 1", baslangic: "2026-11-30", bitis: "2026-12-06" },
      { ad: "Sprint 3", baslangic: "2026-12-14", bitis: "2026-12-20" },
    ],
  });

  it("haftalık: yalnız aktif ekipler, program = toplu devam", () => {
    expect(m.hafta.ekipler.map((x) => x.ad)).toEqual(["Ekip A", "Ekip B"]);
    expect(m.hafta.ekipler.map((x) => x.oranlar)).toEqual([
      [100, 100],
      [0, 100],
    ]);
    expect(m.hafta.program).toEqual([50, 100]);
    expect(m.hafta.sonDevamEdiyor).toBe(true);
    expect(m.hafta.etiketler).toHaveLength(2);
  });

  it("sprint: başlamış sprintler sırayla, aynı hesap", () => {
    expect(m.sprint.etiketler).toEqual(["Sprint 1", "Sprint 2"]);
    expect(m.sprint.ekipler[1].oranlar).toEqual([0, 100]);
    expect(m.sprint.program).toEqual([50, 100]);
    expect(m.sprint.sonDevamEdiyor).toBe(true);
  });
});

describe("programKatilimModelleri", () => {
  it("ekipler ve ortalama yalnız kendi programında; ekipsiz program boş", () => {
    const m = programKatilimModelleri(GIRDI, (id) =>
      id === "1" ? "yazilim" : "animasyon",
    );
    expect(m.yazilim.hafta.ekipler.map((x) => x.ad)).toEqual(["Ekip A"]);
    expect(m.yazilim.hafta.program).toEqual([100, 100]);
    expect(m.animasyon.hafta.ekipler.map((x) => x.ad)).toEqual(["Ekip B"]);
    expect(m.animasyon.hafta.program).toEqual([0, 100]);
    expect(m.yeni_medya.hafta.ekipler).toEqual([]);
  });
});
