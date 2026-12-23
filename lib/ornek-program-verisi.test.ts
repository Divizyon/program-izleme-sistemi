import { describe, expect, it } from "vitest";

import {
  ORNEK_PROGRAMLAR,
  ornekAktifKatilimci,
  ornekEkipler,
  ornekEtkinlikler,
  ornekKatilan,
  ornekKatilimGirdisi,
} from "./ornek-program-verisi";

describe("örnek program verisi", () => {
  it("Animasyon 50, Yeni Medya 60; toplam 110 farklı kişi", () => {
    const kisiler = ORNEK_PROGRAMLAR.flatMap((p) =>
      ornekEkipler(p).flatMap((e) => e.uyeler),
    );
    expect(new Set(kisiler).size).toBe(110);
    expect(ornekEkipler("animasyon").flatMap((e) => e.uyeler)).toHaveLength(50);
  });

  it("ortak etkinlik iki programda, ötekiler tek programda", () => {
    const e = ornekEtkinlikler("2026-12-01", "2026-12-07");
    expect(e.map((x) => [x.gun, x.programlar])).toEqual([
      ["2026-12-01", ["animasyon"]],
      ["2026-12-02", ["yeni_medya"]],
      ["2026-12-03", ["animasyon"]],
      ["2026-12-04", ["animasyon", "yeni_medya"]],
      ["2026-12-07", ["yeni_medya"]],
    ]);
  });

  it("haftalık aktif örnek kişi: her açılışta aynı, verilen sayıyı aşmaz", () => {
    const hafta = ornekAktifKatilimci("2026-12-14", 104);
    expect(ornekAktifKatilimci("2026-12-14", 104)).toBe(hafta);
    expect(hafta).toBeGreaterThan(0);
    expect(hafta).toBeLessThanOrEqual(104);
    expect(ornekAktifKatilimci("2026-12-14", -3)).toBe(0);
  });

  it("devam girdisi yalnız programın etkinlikleri; katılan sayısı takvimle aynı", () => {
    const g = ornekKatilimGirdisi("animasyon", {
      programBaslangic: "2026-12-01",
      bugun: "2026-12-03",
      sprintler: [],
    });
    expect(g.etkinlikler.map((e) => e.gun)).toEqual([
      "2026-12-01",
      "2026-12-03",
    ]);
    expect(g.uyelikler).toHaveLength(50);
    expect(
      g.kayitlar.filter(
        (k) => k.etkinlikId === "ornek-2026-12-01" && k.durum === "attended",
      ),
    ).toHaveLength(
      ornekKatilan(ornekEtkinlikler("2026-12-01", "2026-12-01")[0]),
    );
  });
});
