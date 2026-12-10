import { describe, expect, it } from "vitest";

import { ilkGuncelPlan } from "./ilk-guncel-plan";
import type { SprintBaslangicPlani } from "./sprint-baslangic-plani";

const kart = (id: string, ilk: string | null, ekip = "squad-01") => ({
  id,
  ad: `Kart ${id}`,
  ekip,
  ilkTeslimTarihi: ilk,
});

const plan: SprintBaslangicPlani = {
  sprintId: 4,
  kayitZamani: "2026-12-07T00:05:00Z",
  epicler: [
    kart("a", "2026-12-08"), // pi-e2, değişmedi
    kart("b", "2026-12-09"), // pi-e2, ertelendi
    kart("c", null), // pi-e3, sonradan tarih verildi
    kart("d", "2026-12-10"), // pi-e3, tarihi silindi
    kart("e", "2026-12-11"), // pi-e3, ClickUp'ta silindi
    kart("y", "2026-12-08"), // epic etiketi yok: girmez
  ],
};

const etiketler = new Map<string, string[]>([
  ["a", ["pi-e2"]],
  ["b", ["pi-e2", "pi-us-41"]],
  ["c", ["pi-epic-3"]],
  ["d", ["pi-e3"]],
  ["e", ["pi-e3"]],
  ["y", ["pi-us-41"]],
]);

const guncel = new Map<string, string | null>([
  ["a", "2026-12-08"],
  ["b", "2026-12-12"],
  ["c", "2026-12-11"],
  ["d", null],
  ["y", "2026-12-09"],
]);

describe("ilkGuncelPlan (T-44.1)", () => {
  const sonuc = ilkGuncelPlan(plan, etiketler, guncel);

  it("yalnızca epic etiketli kartlar, epic'e gruplu ve sıralı", () => {
    expect(sonuc.epicler.map((e) => e.anahtar)).toEqual(["pi-e2", "pi-e3"]);
    expect(sonuc.kartSayisi).toBe(5);
  });

  it("ilk tarih plan kaydından, güncel tarih bugünkü bitiş gününden", () => {
    const b = sonuc.epicler[0].kartlar.find((k) => k.id === "b");
    expect(b).toMatchObject({
      ilkTarih: "2026-12-09",
      guncelTarih: "2026-12-12",
      degisti: true,
    });
    const a = sonuc.epicler[0].kartlar.find((k) => k.id === "a");
    expect(a?.degisti).toBe(false);
  });

  it("tarihin sonradan verilmesi ya da silinmesi değişiklik sayılır", () => {
    const e3 = sonuc.epicler[1];
    expect(e3.kartlar.find((k) => k.id === "c")?.degisti).toBe(true);
    expect(e3.kartlar.find((k) => k.id === "d")?.degisti).toBe(true);
  });

  it("ClickUp'ta olmayan kart değişmiş sayılmaz, işaretlenir", () => {
    const e = sonuc.epicler[1].kartlar.find((k) => k.id === "e");
    expect(e).toMatchObject({
      kartYok: true,
      degisti: false,
      guncelTarih: null,
    });
  });

  it("değişen sayıları epic ve toplam düzeyinde", () => {
    expect(sonuc.epicler.map((e) => [e.kartSayisi, e.degisenSayisi])).toEqual([
      [2, 1],
      [3, 2],
    ]);
    expect(sonuc.degisenSayisi).toBe(3);
  });

  it("epic satırında en geç ilk ve güncel tarih", () => {
    expect(sonuc.epicler[0]).toMatchObject({
      enGecIlkTarih: "2026-12-09",
      enGecGuncelTarih: "2026-12-12",
    });
    expect(sonuc.epicler[1]).toMatchObject({
      enGecIlkTarih: "2026-12-11",
      enGecGuncelTarih: "2026-12-11",
    });
  });

  it("değişen kartlar epic içinde üstte", () => {
    expect(sonuc.epicler[0].kartlar.map((k) => k.id)).toEqual(["b", "a"]);
  });

  it("plan boşsa boş sonuç", () => {
    expect(ilkGuncelPlan({ ...plan, epicler: [] }, etiketler, guncel)).toEqual({
      epicler: [],
      kartSayisi: 0,
      degisenSayisi: 0,
    });
  });
});
