import { describe, expect, it } from "vitest";

import { haftalikGrafikErisimi } from "./erisim";
import { grafikGirdisiniKur, type HamVeri } from "./donusum";

describe("erişim", () => {
  it("Direktörlük açıyor; rolü olmayan 403; oturum yoksa 401", () => {
    expect(haftalikGrafikErisimi({ kullaniciId: "k", rol: "direktor" })).toBe(
      200,
    );
    expect(haftalikGrafikErisimi({ kullaniciId: "k", rol: null })).toBe(403);
    expect(haftalikGrafikErisimi(null)).toBe(401);
  });
});

describe("grafiğin girdisi", () => {
  const ham: HamVeri = {
    programlar: [
      { id: 1, starts_on: "2026-10-01", ends_on: "2026-11-30" },
      { id: 2, starts_on: "2026-12-02", ends_on: "2027-02-28" },
    ],
    olaylar: [
      { id: 10, iteration_id: 2, starts_at: "2026-12-02T07:00:00Z" },
      { id: 5, iteration_id: 1, starts_at: "2026-11-20T07:00:00Z" },
    ],
    uyelikler: [
      {
        user_id: "a",
        member_role: "uye",
        joined_on: "2026-12-02",
        left_on: null,
      },
      {
        user_id: "a",
        member_role: "uye",
        joined_on: "2026-11-01",
        left_on: "2026-12-01",
      },
      {
        user_id: "b",
        member_role: "uye",
        joined_on: "2026-12-03",
        left_on: "2026-12-05",
      },
      {
        user_id: "m",
        member_role: "mentor",
        joined_on: "2026-12-02",
        left_on: null,
      },
    ],
  };

  it("program başlangıcı bitişik iterasyon zincirinin ilk günü; seed girmez (T-1.1)", () => {
    const girdi = grafikGirdisiniKur(
      {
        programlar: [
          { id: 3, starts_on: "2026-11-19", ends_on: "2026-11-24" },
          { id: 4, starts_on: "2026-11-25", ends_on: "2026-11-29" },
          { id: 2, starts_on: "2026-12-07", ends_on: "2026-12-11" },
          { id: 5, starts_on: "2026-11-30", ends_on: "2026-12-06" },
          { id: 6, starts_on: "2026-12-07", ends_on: "2026-12-13" },
        ],
        olaylar: [
          { id: 30, iteration_id: 3, starts_at: "2026-11-20T07:00:00Z" },
          { id: 31, iteration_id: 6, starts_at: "2026-12-08T07:00:00Z" },
          { id: 32, iteration_id: 2, starts_at: "2026-12-09T07:00:00Z" },
        ],
        uyelikler: [],
      },
      {
        etkinlikler: [
          { id: "30", gun: "2026-11-20", senkronBasarili: true },
          { id: "31", gun: "2026-12-08", senkronBasarili: true },
          { id: "32", gun: "2026-12-09", senkronBasarili: true },
        ],
        kayitlar: [],
      },
      "2026-12-10",
    )!;
    expect(girdi.programBaslangic).toBe("2026-11-19");
    expect(girdi.etkinlikler.map((e) => e.id)).toEqual(["30", "31"]);
  });

  it("bugünkü program, programın etkinlikleri ve geçerli üyeler", () => {
    const girdi = grafikGirdisiniKur(
      ham,
      {
        etkinlikler: [
          { id: "10", gun: "2026-12-02", senkronBasarili: true },
          { id: "5", gun: "2026-11-20", senkronBasarili: true },
        ],
        kayitlar: [],
      },
      "2026-12-08",
    );
    expect(girdi?.programBaslangic).toBe("2026-12-02");
    expect(girdi?.etkinlikler.map((e) => e.id)).toEqual(["10"]);
    // b ayrıldı, m mentor; a ekip değiştirdi, başlangıcı ilk üyeliğinden.
    expect(girdi?.katilimcilar).toEqual([
      { id: "a", aktif: true, baslangic: "2026-11-01" },
    ]);
  });

  it("program yoksa null", () => {
    expect(
      grafikGirdisiniKur(
        { ...ham, programlar: [] },
        { etkinlikler: [], kayitlar: [] },
        "2026-12-08",
      ),
    ).toBeNull();
  });
});
