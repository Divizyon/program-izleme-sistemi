import { describe, expect, it } from "vitest";

import { katilimciAktifliginiKur } from "./gunluk-aktiflik";

const girdi = (gun: string, girdiSayisi: number, programGunu = true) => ({
  kullaniciId: "k1",
  gun,
  girdiSayisi,
  programGunu,
});

const temel = {
  programGunleri: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
  bugun: "2026-12-03",
  programaBaslangic: "2026-12-01",
};

describe("katilimciAktifliginiKur (E4-T02)", () => {
  it("başlangıçtan bugüne program günlerinde kayıt bıraktığı gün / toplam", () => {
    const a = katilimciAktifliginiKur({
      ...temel,
      girdiler: [girdi("2026-12-01", 3), girdi("2026-12-03", 1)],
    });
    expect([a.kayitliGun, a.toplamGun]).toEqual([2, 3]);
    expect(a.satirlar).toEqual([
      { gun: "2026-12-01", programGunu: true, girdiSayisi: 3 },
      { gun: "2026-12-02", programGunu: true, girdiSayisi: 0 },
      { gun: "2026-12-03", programGunu: true, girdiSayisi: 1 },
    ]);
  });

  it("programa başlamadan önceki ve gelecek günler sayılmaz", () => {
    const a = katilimciAktifliginiKur({
      ...temel,
      programaBaslangic: "2026-12-02",
      girdiler: [girdi("2026-12-01", 1)],
    });
    expect([a.kayitliGun, a.toplamGun]).toEqual([0, 2]);
    expect(a.satirlar.map((s) => s.gun)).toEqual(["2026-12-02", "2026-12-03"]);
  });

  it("program dışı gün girdisiyle görünür, sayıya girmez", () => {
    const a = katilimciAktifliginiKur({
      ...temel,
      girdiler: [girdi("2026-12-01", 1), girdi("2026-12-06", 1, false)],
    });
    expect([a.kayitliGun, a.toplamGun]).toEqual([1, 3]);
    expect(a.satirlar.at(-1)).toEqual({
      gun: "2026-12-06",
      programGunu: false,
      girdiSayisi: 1,
    });
  });

  it("silinen girdi gelmez: tek girdisi silinen gün Kayıt yok olur", () => {
    // T-2.4 silinen girdiyi saymaz; o günün satırı okumada hiç yoktur.
    const a = katilimciAktifliginiKur({ ...temel, girdiler: [] });
    expect(a.kayitliGun).toBe(0);
    expect(a.satirlar.every((s) => s.girdiSayisi === 0)).toBe(true);
  });
});
