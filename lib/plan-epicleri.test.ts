import { describe, expect, it } from "vitest";

import {
  kartinEpigi,
  planEpicleri,
  planiEpicKartlarinaSuz,
  teslimToplamiMetni,
} from "./plan-epicleri";
import type { SprintBaslangicPlani } from "./sprint-baslangic-plani";
import type { EpicGuncelDurumu } from "./teslim-etiketi";

// Bugün 10 Aralık 2026, öğle (Türkiye saati).
const SIMDI = "2026-12-10T09:00:00Z";

const kart = (id: string, ilkTeslimTarihi: string | null) => ({
  id,
  ad: `Kart ${id}`,
  ekip: "program-izleme",
  ilkTeslimTarihi,
});

const PLAN: SprintBaslangicPlani = {
  sprintId: 6,
  kayitZamani: "2026-12-07T06:00:00.000Z",
  epicler: [
    kart("a", "2026-12-08"), // pi-e2, kapalı, zamanında
    kart("b", "2026-12-09"), // pi-e2, açık, gecikmiş
    kart("c", "2026-12-12"), // pi-e3 (eski biçim), açık
    kart("d", "2026-12-11"), // gnl-e1, kapalı, geç
    kart("x", "2026-12-11"), // yalnızca altyapi: plana girmez
    kart("y", null), // etiket yok: plana girmez
  ],
};

const ETIKETLER = new Map<string, readonly string[]>([
  ["a", ["pi-e2", "pi-us-41"]],
  ["b", ["PI-E2", "pi-us-42"]],
  ["c", ["pi-epic-3", "pi-us-50"]],
  ["d", ["gnl-e1", "gnl-us-1-2"]],
  ["x", ["altyapi"]],
]);

const GUNCEL = new Map<string, EpicGuncelDurumu>([
  ["a", { durum: "closed", kapanisZamani: "2026-12-08T10:00:00Z" }],
  ["b", { durum: "in progress", kapanisZamani: null }],
  ["c", { durum: "Open", kapanisZamani: null }],
  ["d", { durum: "CLOSED", kapanisZamani: "2026-12-12T08:00:00Z" }],
]);

describe("kartinEpigi", () => {
  it("epic etiketinden squad ve numara; eski pi-epic-N de epic", () => {
    expect(kartinEpigi(["pi-e2", "pi-us-1"])).toEqual({ squad: "pi", epic: 2 });
    expect(kartinEpigi(["pi-epic-3"])).toEqual({ squad: "pi", epic: 3 });
  });

  it("epic etiketi yoksa ya da çakışıyorsa null", () => {
    expect(kartinEpigi(["altyapi"])).toBeNull();
    expect(kartinEpigi([])).toBeNull();
    expect(kartinEpigi(["pi-e2", "pi-e3"])).toBeNull();
  });
});

describe("planiEpicKartlarinaSuz", () => {
  it("yalnızca epic etiketli kartlar kalır (hafta sayıları bununla)", () => {
    expect(
      planiEpicKartlarinaSuz(PLAN, ETIKETLER).epicler.map((k) => k.id),
    ).toEqual(["a", "b", "c", "d"]);
  });
});

describe("planEpicleri", () => {
  const gruplar = planEpicleri(PLAN, ETIKETLER, GUNCEL, SIMDI);

  it("kartlar epic'e göre gruplu; epic etiketi olmayan kart yok", () => {
    expect(gruplar.map((g) => g.anahtar)).toEqual(["gnl-e1", "pi-e2", "pi-e3"]);
    expect(gruplar.flatMap((g) => g.kartlar.map((k) => k.id))).not.toContain(
      "x",
    );
  });

  it("başlıkta kart sayısı, kapanan sayısı ve en geç ilk teslim", () => {
    expect(gruplar.find((g) => g.anahtar === "pi-e2")).toMatchObject({
      kartSayisi: 2,
      kapananSayisi: 1,
      enGecIlkTeslim: "2026-12-09",
    });
  });

  it("teslim etiketi kart bazında, başlıkta toplam", () => {
    const pi2 = gruplar.find((g) => g.anahtar === "pi-e2")!;
    expect(pi2.kartlar.map((k) => k.metin)).toEqual([
      "Zamanında",
      "Gecikmiş (1 gün)",
    ]);
    expect(teslimToplamiMetni(pi2.teslimToplami)).toBe(
      "1 Zamanında · 1 Gecikmiş",
    );
    expect(gruplar.find((g) => g.anahtar === "gnl-e1")?.kartlar[0]?.metin).toBe(
      "Geç",
    );
  });

  it("kartlar ilk teslime göre, tarihsizler sonda", () => {
    const plan = {
      ...PLAN,
      epicler: [
        kart("p", null),
        kart("q", "2026-12-15"),
        kart("r", "2026-12-11"),
      ],
    };
    const etiketler = new Map([
      ["p", ["pi-e5"]],
      ["q", ["pi-e5"]],
      ["r", ["pi-e5"]],
    ]);
    const [grup] = planEpicleri(plan, etiketler, new Map(), SIMDI);
    expect(grup?.kartlar.map((k) => k.id)).toEqual(["r", "q", "p"]);
    expect(grup?.enGecIlkTeslim).toBe("2026-12-15");
  });

  it("etiketli kart yoksa grup yok; toplam metni '—'", () => {
    expect(planEpicleri(PLAN, new Map(), GUNCEL, SIMDI)).toEqual([]);
    expect(
      teslimToplamiMetni({
        zamaninda: 0,
        gec: 0,
        bugun: 0,
        gecikmis: 0,
        acik: 0,
        dogrulanamadi: 0,
      }),
    ).toBe("—");
  });
});
