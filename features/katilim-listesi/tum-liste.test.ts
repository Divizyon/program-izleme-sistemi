import { describe, expect, it } from "vitest";

import type { ListeGirdisi } from "./liste";
import { sprintDurumu, SPRINT_ESIKLERI, tumListeModeli } from "./tum-liste";

const etk = (id: string, gun: string, tur: string) => ({
  id,
  gun,
  senkronBasarili: true,
  tur,
});
const kayit = (k: string, e: string, durum: "attended" | "absent") => ({
  katilimciId: k,
  etkinlikId: e,
  durum,
});

const GIRDI = {
  katilimcilar: [
    {
      id: "a",
      ad: "Ada Yıl",
      rol: "Üye",
      ekip: "Ekip 1",
      baslangic: "2026-12-01",
      aktif: true,
    },
    {
      id: "b",
      ad: "Can Su",
      rol: "Üye",
      ekip: "Ekip 2",
      baslangic: "2026-12-01",
      aktif: true,
    },
  ],
  programGunleri: ["2026-12-01", "2026-12-02", "2026-12-08", "2026-12-09"],
  etkinlikler: [
    etk("1", "2026-12-01", "program_gunu"),
    etk("2", "2026-12-02", "program_gunu"),
    etk("3", "2026-12-02", "toplanti"),
    etk("4", "2026-12-08", "program_gunu"),
    etk("5", "2026-12-09", "program_gunu"),
  ],
  kayitlar: [
    kayit("a", "1", "attended"),
    kayit("a", "2", "attended"),
    kayit("a", "3", "absent"),
    kayit("a", "4", "attended"),
    kayit("a", "5", "absent"),
    kayit("b", "1", "attended"),
    kayit("b", "2", "absent"),
    kayit("b", "4", "absent"),
    kayit("b", "5", "absent"),
  ],
  bugun: "2026-12-10",
  sprintler: [
    { id: 1, ad: "Sprint 1", baslangic: "2026-12-01", bitis: "2026-12-07" },
    { id: 2, ad: "Sprint 2", baslangic: "2026-12-08", bitis: "2026-12-14" },
    { id: 3, ad: "Sprint 3", baslangic: "2026-12-15", bitis: "2026-12-21" },
  ],
} as unknown as ListeGirdisi;

describe("sprintDurumu", () => {
  it("eşikler: ≥80 tam, >0 kısmen, 0 katılmadı, yok veri yok", () => {
    expect(SPRINT_ESIKLERI).toEqual({ tam: 80, kismen: 0 });
    expect([100, 80, 79.9, 0.1, 0, null].map(sprintDurumu)).toEqual([
      "tam",
      "tam",
      "kismen",
      "kismen",
      "katilmadi",
      "veri_yok",
    ]);
  });
});

describe("tumListeModeli", () => {
  const aktif = new Map([["a", ["2026-12-01", "2026-12-08", "2026-12-20"]]]);
  const m = tumListeModeli(GIRDI, aktif, [
    "2026-12-01",
    "2026-12-02",
    "2026-12-08",
    "2026-12-09",
  ]);

  it("yalnız başlamış sprintler, ekipler sıralı", () => {
    expect(m.sprintAdlari).toEqual(["Sprint 1", "Sprint 2"]);
    expect(m.ekipler).toEqual(["Ekip 1", "Ekip 2"]);
  });

  it("sprint devamı yalnız program günlerinden", () => {
    const a = m.kisiler.find((k) => k.id === "a")!;
    // Sprint 1: 1, 2 katıldı (toplantı sayılmaz) → %100; Sprint 2: 4 var, 5 yok → %50
    expect(a.sprintler.map((s) => [s.oran, s.durum])).toEqual([
      [100, "tam"],
      [50, "kismen"],
    ]);
    expect(a.katildigiSprint).toBe(2);
    expect(a.ortalamaDevam).toBe(75);
    // 4 program gününün 2'sinde yazdı; program dışı gün sayılmaz.
    expect(a.aktiflik).toBe(50);
  });

  it("katılmadığı sprint ve aktiflik kaydı olmayan kişi", () => {
    const b = m.kisiler.find((k) => k.id === "b")!;
    expect(b.sprintler.map((s) => s.durum)).toEqual(["kismen", "katilmadi"]);
    expect(b.katildigiSprint).toBe(1);
    expect(b.aktiflik).toBe(0);
  });

  it("aktiflik okunamadıysa null", () => {
    expect(tumListeModeli(GIRDI, null, []).kisiler[0].aktiflik).toBeNull();
  });
});
