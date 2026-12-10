import { describe, expect, it } from "vitest";

import {
  listeGirdisiniKur,
  type GunlukKatilimi,
  type HamVeri,
} from "./donusum";

const BUGUN = "2026-12-08";

const PROGRAMLAR: HamVeri["programlar"] = [
  // Bitişik değil (28 Kasım → 1 Aralık): ayrı programlar.
  { id: 1, name: "Güz", starts_on: "2026-10-01", ends_on: "2026-11-28" },
  { id: 2, name: "Kış", starts_on: "2026-12-01", ends_on: "2027-02-28" },
];

function ham(ek: Partial<HamVeri> = {}): HamVeri {
  return {
    programlar: PROGRAMLAR,
    sprintler: [
      { iteration_id: 1, starts_on: "2026-11-17", ends_on: "2026-11-28" },
      { iteration_id: 2, starts_on: "2026-12-01", ends_on: "2026-12-14" },
    ],
    olaylar: [
      // 1 Aralık 07:00 UTC = 10:00 TR; 3 Aralık 22:30 UTC = 4 Aralık 01:30 TR.
      { id: 10, iteration_id: 2, starts_at: "2026-12-01T07:00:00Z" },
      { id: 11, iteration_id: 2, starts_at: "2026-12-03T22:30:00Z" },
      { id: 12, iteration_id: 2, starts_at: "2026-12-01T12:00:00Z" },
      { id: 5, iteration_id: 1, starts_at: "2026-11-20T07:00:00Z" },
    ],
    squadlar: [
      { id: 1, name: "Ekip A" },
      { id: 2, name: "Ekip B" },
    ],
    uyelikler: [
      {
        squad_id: 1,
        user_id: "a",
        member_role: "uye",
        joined_on: "2026-12-01",
        left_on: null,
      },
      {
        squad_id: 2,
        user_id: "b",
        member_role: "uye",
        joined_on: "2026-12-03",
        left_on: null,
      },
      {
        squad_id: 1,
        user_id: "m",
        member_role: "mentor",
        joined_on: "2026-12-01",
        left_on: null,
      },
    ],
    kullanicilar: [
      { id: "a", name: "Ayşe", surname: "Kaya", is_active: true },
      { id: "b", name: "Burak", surname: "Er", is_active: true },
      { id: "m", name: "Mert", surname: "Ak", is_active: true },
    ],
    ...ek,
  };
}

const KATILIM: GunlukKatilimi = {
  etkinlikler: [
    { id: "10", gun: "2026-12-01", senkronBasarili: true },
    { id: "11", gun: "2026-12-04", senkronBasarili: true },
    { id: "5", gun: "2026-11-20", senkronBasarili: true },
  ],
  kayitlar: [{ katilimciId: "a", etkinlikId: "10", durum: "attended" }],
};

describe("program kapsamı (T-1.1)", () => {
  it("program yoksa null", () => {
    expect(listeGirdisiniKur(ham(), KATILIM, "2026-09-01")).toBeNull();
  });

  it("bitişik iterasyonlar tek program: etkinlik, gün ve sprintler zincirden", () => {
    // Dev'deki gibi: İterasyon 3 (30 Kas–6 Ara) ve İterasyon 4 (7–13 Ara)
    // bitişik; aynı gün başlayan Seed İterasyon 2 (7–11 Ara) zincire girmez.
    const girdi = listeGirdisiniKur(
      ham({
        programlar: [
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
        ],
        sprintler: [
          { iteration_id: 5, starts_on: "2026-11-30", ends_on: "2026-12-06" },
          { iteration_id: 2, starts_on: "2026-12-07", ends_on: "2026-12-11" },
          { iteration_id: 6, starts_on: "2026-12-07", ends_on: "2026-12-13" },
        ],
        olaylar: [
          { id: 20, iteration_id: 5, starts_at: "2026-12-01T07:00:00Z" },
          { id: 21, iteration_id: 6, starts_at: "2026-12-08T07:00:00Z" },
          { id: 22, iteration_id: 2, starts_at: "2026-12-09T07:00:00Z" },
          { id: 23, iteration_id: null, starts_at: "2026-12-09T09:00:00Z" },
        ],
      }),
      {
        etkinlikler: [
          { id: "20", gun: "2026-12-01", senkronBasarili: true },
          { id: "21", gun: "2026-12-08", senkronBasarili: true },
          { id: "22", gun: "2026-12-09", senkronBasarili: true },
          { id: "23", gun: "2026-12-09", senkronBasarili: true },
        ],
        kayitlar: [],
      },
      "2026-12-10",
    )!;
    expect(girdi.etkinlikler.map((e) => e.id)).toEqual(["20", "21"]);
    expect(girdi.programGunleri).toEqual(["2026-12-01", "2026-12-08"]);
    expect(girdi.sprintler).toEqual([
      { baslangic: "2026-11-30", bitis: "2026-12-06" },
      { baslangic: "2026-12-07", bitis: "2026-12-13" },
    ]);
  });
});

describe("katılımcı listesinin girdisi (T-21.1)", () => {
  it("program günleri bugünkü programın takviminden, Türkiye saatiyle ve tekil", () => {
    const girdi = listeGirdisiniKur(ham(), KATILIM, BUGUN);
    expect(girdi?.programGunleri).toEqual(["2026-12-01", "2026-12-04"]);
  });

  it("başka programın etkinliği sayılmıyor; sprintler yalnızca bu programdan", () => {
    const girdi = listeGirdisiniKur(ham(), KATILIM, BUGUN);
    expect(girdi?.etkinlikler.map((e) => e.id)).toEqual(["10", "11"]);
    expect(girdi?.sprintler).toEqual([
      { baslangic: "2026-12-01", bitis: "2026-12-14" },
    ]);
    expect(girdi?.kayitlar).toEqual(KATILIM.kayitlar);
  });

  it("katılımcılar 'uye' üyeler; ad, rol, ekip ve joined_on başlangıç", () => {
    const girdi = listeGirdisiniKur(ham(), KATILIM, BUGUN);
    expect(girdi?.katilimcilar).toEqual([
      {
        id: "a",
        ad: "Ayşe Kaya",
        rol: "Üye",
        ekip: "Ekip A",
        ekipId: "1",
        baslangic: "2026-12-01",
        aktif: true,
      },
      {
        id: "b",
        ad: "Burak Er",
        rol: "Üye",
        ekip: "Ekip B",
        ekipId: "2",
        baslangic: "2026-12-03",
        aktif: true,
      },
    ]);
  });

  it("mentor üyelikleri ayrı listede; mentor katılımcı sayılmıyor (T-27.1)", () => {
    const girdi = listeGirdisiniKur(ham(), KATILIM, BUGUN);
    expect(girdi?.mentorlar).toEqual([
      { ekipId: "1", ad: "Mert Ak", baslangic: "2026-12-01", bitis: null },
    ]);
    expect(girdi?.katilimcilar.map((k) => k.id)).not.toContain("m");
  });

  it("ayrılmış üye ya da kapalı hesap pasif", () => {
    const girdi = listeGirdisiniKur(
      ham({
        uyelikler: [
          {
            squad_id: 1,
            user_id: "a",
            member_role: "uye",
            joined_on: "2026-12-01",
            left_on: "2026-12-05",
          },
          {
            squad_id: 2,
            user_id: "b",
            member_role: "uye",
            joined_on: "2026-12-03",
            left_on: null,
          },
        ],
        kullanicilar: [
          { id: "a", name: "Ayşe", surname: "Kaya", is_active: true },
          { id: "b", name: "Burak", surname: "Er", is_active: false },
        ],
      }),
      KATILIM,
      BUGUN,
    );
    expect(girdi?.katilimcilar.map((k) => [k.id, k.aktif])).toEqual([
      ["a", false],
      ["b", false],
    ]);
  });

  it("ekip değiştiren kişinin ekibi bugünkü, başlangıcı ilk üyeliği", () => {
    const girdi = listeGirdisiniKur(
      ham({
        uyelikler: [
          {
            squad_id: 1,
            user_id: "a",
            member_role: "uye",
            joined_on: "2026-11-01",
            left_on: "2026-12-02",
          },
          {
            squad_id: 2,
            user_id: "a",
            member_role: "uye",
            joined_on: "2026-12-02",
            left_on: null,
          },
        ],
      }),
      KATILIM,
      BUGUN,
    );
    expect(girdi?.katilimcilar).toEqual([
      expect.objectContaining({
        id: "a",
        ekip: "Ekip B",
        baslangic: "2026-11-01",
        aktif: true,
      }),
    ]);
  });

  it("program yoksa null", () => {
    expect(
      listeGirdisiniKur(ham({ programlar: [] }), KATILIM, BUGUN),
    ).toBeNull();
  });
});
