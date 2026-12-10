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
      eklenenSayisi: 0,
      cikarilanSayisi: 0,
      ekTeslimSayisi: 0,
    });
  });

  it("bugünkü küme verilmezse her kart planlı", () => {
    expect(
      sonuc.epicler
        .flatMap((e) => e.kartlar)
        .every((k) => k.kapsam === "planli"),
    ).toBe(true);
  });
});

describe("ilkGuncelPlan · kapsam değişikliği (T-44.2)", () => {
  // Bugün sprintte: a, b, c, d (planlı) + n (sonradan eklendi) + z (epic
  // etiketi yok). Planda olup bugün sprintte olmayan: e (ClickUp'ta yok),
  // f (başka sprinte taşındı → kapsamdan çıkarıldı).
  const planF: SprintBaslangicPlani = {
    ...plan,
    epicler: [...plan.epicler, kart("f", "2026-12-09")],
  };
  const etiketlerF = new Map([
    ...etiketler,
    ["f", ["pi-e2"]],
    ["n", ["pi-e3"]],
    ["z", ["pi-us-44"]],
  ]);
  const guncelF = new Map([...guncel, ["f", "2026-12-20"]]);
  const bugunSprintte = [
    { id: "a", ad: "Kart a", ekip: "squad-01", guncelTarih: "2026-12-08" },
    { id: "b", ad: "Kart b", ekip: "squad-01", guncelTarih: "2026-12-12" },
    { id: "c", ad: "Kart c", ekip: "squad-01", guncelTarih: "2026-12-11" },
    { id: "d", ad: "Kart d", ekip: "squad-01", guncelTarih: null },
    { id: "n", ad: "Kart n", ekip: "squad-02", guncelTarih: "2026-12-15" },
    { id: "z", ad: "Kart z", ekip: "squad-02", guncelTarih: "2026-12-15" },
  ];
  const sonuc = ilkGuncelPlan(planF, etiketlerF, guncelF, bugunSprintte);
  const bul = (id: string) =>
    sonuc.epicler.flatMap((e) => e.kartlar).find((k) => k.id === id);

  it("planda olmayan kart 'sonradan eklendi', ilk tarihi yok", () => {
    expect(bul("n")).toMatchObject({
      kapsam: "sonradan-eklendi",
      ilkTarih: null,
      guncelTarih: "2026-12-15",
      degisti: false,
    });
  });

  it("planda olup sprintte olmayan aktif kart 'kapsamdan çıkarıldı'", () => {
    expect(bul("f")).toMatchObject({
      kapsam: "kapsamdan-cikarildi",
      kartYok: false,
    });
  });

  it("ClickUp'ta olmayan kart çıkarılmış sayılmaz (T-44.1 kuralı)", () => {
    expect(bul("e")).toMatchObject({ kapsam: "planli", kartYok: true });
  });

  it("epic etiketi olmayan yeni kart girmez", () => {
    expect(bul("z")).toBeUndefined();
  });

  it("sayılar epic ve toplam düzeyinde", () => {
    expect(
      sonuc.epicler.map((e) => [
        e.anahtar,
        e.kartSayisi,
        e.eklenenSayisi,
        e.cikarilanSayisi,
      ]),
    ).toEqual([
      ["pi-e2", 3, 0, 1],
      ["pi-e3", 4, 1, 0],
    ]);
    expect(sonuc).toMatchObject({ eklenenSayisi: 1, cikarilanSayisi: 1 });
  });

  it("çıkarılıp geri alınan kart tek satır, toplamda bir kez", () => {
    // b bugün sprintte: hem planda hem bugünkü kümede, tek satır ve planlı.
    const b = sonuc.epicler
      .flatMap((e) => e.kartlar)
      .filter((k) => k.id === "b");
    expect(b).toHaveLength(1);
    expect(b[0].kapsam).toBe("planli");
    // Bugünkü kümede aynı kart iki kez gelse de bir kez sayılır.
    const ikiKez = ilkGuncelPlan(planF, etiketlerF, guncelF, [
      ...bugunSprintte,
      bugunSprintte[4],
    ]);
    expect(ikiKez.kartSayisi).toBe(sonuc.kartSayisi);
  });

  it("kapsamı değişen kart epic içinde üstte", () => {
    expect(sonuc.epicler[0].kartlar.map((k) => k.id)[0]).toMatch(/[bf]/);
    expect(sonuc.epicler[1].kartlar.map((k) => k.id)).toContain("n");
  });
});

describe("ilkGuncelPlan · ek kapsamdan teslim ve geri alınan kart (T-44.2)", () => {
  const sade: SprintBaslangicPlani = {
    sprintId: 4,
    kayitZamani: "2026-12-07T00:05:00Z",
    epicler: [kart("g", "2026-12-09")],
  };
  const etk = new Map([
    ["g", ["pi-e5"]],
    ["k", ["pi-e5"]],
    ["m", ["pi-e5"]],
  ]);
  const bugun = [
    // g çıkarılıp geri alındı, tarihi de ertelendi.
    {
      id: "g",
      ad: "Kart g",
      ekip: null,
      guncelTarih: "2026-12-12",
      durum: "in progress",
    },
    {
      id: "k",
      ad: "Kart k",
      ekip: null,
      guncelTarih: "2026-12-10",
      durum: "Closed",
    },
    {
      id: "m",
      ad: "Kart m",
      ekip: null,
      guncelTarih: "2026-12-11",
      durum: "in progress",
    },
  ];
  const sonuc = ilkGuncelPlan(sade, etk, new Map([["g", "2026-12-12"]]), bugun);
  const bul = (id: string) => sonuc.epicler[0].kartlar.find((k) => k.id === id);

  it("geri alınan kartın ilk ve güncel tarihi birlikte görünür", () => {
    expect(bul("g")).toMatchObject({
      kapsam: "planli",
      ilkTarih: "2026-12-09",
      guncelTarih: "2026-12-12",
      degisti: true,
    });
  });

  it("sonradan eklenip kapanan kart 'Ek kapsamdan teslim'", () => {
    expect(bul("k")).toMatchObject({
      kapsam: "sonradan-eklendi",
      ekKapsamdanTeslim: true,
    });
    expect(bul("m")?.ekKapsamdanTeslim).toBe(false);
    expect(bul("g")?.ekKapsamdanTeslim).toBe(false);
    expect(sonuc).toMatchObject({ eklenenSayisi: 2, ekTeslimSayisi: 1 });
    expect(sonuc.epicler[0].ekTeslimSayisi).toBe(1);
  });

  it("durumu bilinmeyen eklenen kart teslim sayılmaz", () => {
    const s = ilkGuncelPlan(sade, etk, new Map(), [
      { id: "k", ad: "Kart k", ekip: null, guncelTarih: null },
    ]);
    expect(s.ekTeslimSayisi).toBe(0);
  });
});
