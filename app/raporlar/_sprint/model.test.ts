import { describe, expect, it } from "vitest";

import type { EkipKarti, EkipListesiGirdisi } from "@/lib/ekip-listesi";

import {
  durumDagilimi,
  durumKodu,
  epicKirilimi,
  epicSutunlari,
  sprintRaporuModeli,
  zamanSayilari,
} from "./model";

const S5 = {
  id: 5,
  programId: 1,
  ad: "Sprint 5",
  baslangic: "2026-12-07",
  bitis: "2026-12-18",
};

function kart(
  id: string,
  ekip: string,
  durum: string,
  hedefTarih: string | null,
  kapanisZamani: string | null = null,
): EkipKarti {
  return {
    id,
    tur: "us",
    durum,
    hedefTarih,
    kapanisZamani,
    baslik: `Kart ${id}`,
    ekip,
    sprintId: 5,
  };
}

describe("durumKodu", () => {
  it("noktalı i'yi ve büyük harfi tek biçime indirir", () => {
    expect(durumKodu("pendi\u0307ng")).toBe("pending");
    expect(durumKodu("In Progress")).toBe("in_progress");
  });
});

describe("durumDagilimi", () => {
  it("tuvaldeki sırayla; bilinmeyen durum sonda kendi adıyla", () => {
    const d = durumDagilimi([
      kart("1", "a", "closed", null),
      kart("2", "a", "Open", null),
      kart("3", "a", "beklemede", null),
      kart("4", "a", "CLOSED", null),
    ]);
    expect(d).toEqual([
      { ad: "Open", sayi: 1, renk: "open" },
      { ad: "Closed", sayi: 2, renk: "closed" },
      { ad: "Beklemede", sayi: 1, renk: "diger" },
    ]);
  });
});

describe("zamanSayilari", () => {
  const an = new Date("2026-12-15T12:00:00+03:00");
  it("geciken, bugün biten ve kapanış zamanlaması", () => {
    const z = zamanSayilari(
      [
        kart("g1", "a", "open", "2026-12-10"), // 5 gün gecikmiş
        kart("g2", "a", "in progress", "2026-12-13"), // 2 gün
        kart("b1", "a", "open", "2026-12-15"), // bugün biten
        kart("z1", "a", "closed", "2026-12-09", "2026-12-09T10:00:00Z"),
        kart("l1", "a", "closed", "2026-12-09", "2026-12-11T10:00:00Z"),
        kart("e1", "a", "closed", "2026-12-12", "2026-12-10T10:00:00Z"),
        kart("t0", "a", "closed", null, "2026-12-10T10:00:00Z"),
      ],
      an,
      true,
    );
    expect(z).toMatchObject({
      geciken: 2,
      bugunBiten: 1,
      zamaninda: 1,
      gec: 1,
      erken: 1,
      enUzun: 5,
      ortalama: 3.5,
    });
  });

  it("biten sprintte bugün biten sayılmaz", () => {
    const z = zamanSayilari([kart("b1", "a", "open", "2026-12-15")], an, false);
    expect(z.bugunBiten).toBe(0);
  });
});

describe("epicKirilimi", () => {
  it("epic etiketine göre kapanan / toplam; etiketsiz kart girmez", () => {
    const satirlar = epicKirilimi({
      kartlar: [
        { id: "1", durum: "closed" },
        { id: "2", durum: "open" },
        { id: "3", durum: "closed" },
        { id: "4", durum: "open" },
      ],
      etiketler: new Map([
        ["1", ["pi-e2"]],
        ["2", ["pi-e2"]],
        ["3", ["gnl-e1"]],
      ]),
    });
    expect(satirlar).toEqual([
      {
        anahtar: "gnl-e1",
        squad: "gnl",
        ad: "Günlük · Epic 1",
        kapanan: 1,
        toplam: 1,
        ekipSirasi: 0,
      },
      {
        anahtar: "pi-e2",
        squad: "pi",
        ad: "Program İzleme · Epic 2",
        kapanan: 1,
        toplam: 2,
        ekipSirasi: 1,
      },
    ]);
  });
});

describe("epicSutunlari", () => {
  const satir = (squad: string, epic: number, ekipSirasi: number) => ({
    anahtar: `${squad}-e${epic}`,
    squad,
    ad: `${squad} · Epic ${epic}`,
    kapanan: 0,
    toplam: 1,
    ekipSirasi,
  });

  it("solda Günlük ve 360, sağda Marketplace ve PİZ; epic sırası korunur", () => {
    const [sol, sag] = epicSutunlari([
      satir("d360", 1, 0),
      satir("gnl", 2, 1),
      satir("gnl", 3, 1),
      satir("mkt", 4, 2),
      satir("pi", 4, 3),
      satir("pi", 5, 3),
    ]);
    expect(sol.map((e) => e.anahtar)).toEqual(["gnl-e2", "gnl-e3", "d360-e1"]);
    expect(sag.map((e) => e.anahtar)).toEqual(["mkt-e4", "pi-e4", "pi-e5"]);
  });
});

describe("sprintRaporuModeli", () => {
  const uretim: EkipListesiGirdisi = {
    programlar: [
      { id: 1, ad: "P", baslangic: "2026-11-01", bitis: "2027-03-01" },
    ],
    ekipler: [
      { anahtar: "a", ad: "Alfa" },
      { anahtar: "b", ad: "Beta" },
    ],
    sprintler: [S5],
    ekipSprintleri: [
      { ekip: "a", sprintId: 5 },
      { ekip: "b", sprintId: 5 },
    ],
    kartlar: [
      kart("1", "a", "closed", "2026-12-09", "2026-12-09T10:00:00Z"),
      kart("2", "a", "open", "2026-12-20"),
      kart("3", "b", "open", "2026-12-10"),
      kart("4", "b", "closed", "2026-12-11", "2026-12-11T10:00:00Z"),
    ],
    bugun: "2026-12-15",
    simdi: "2026-12-15T09:00:00Z",
  };

  const model = sprintRaporuModeli({
    sprint: S5,
    uretim,
    plan: { baslangic: 3, eklenen: 2, cikarilan: 1 },
    kartlar: null,
    devam: {
      program: 80,
      ekipler: new Map([
        ["a", 70],
        ["b", 90],
      ]),
    },
    simdi: new Date("2026-12-15T12:00:00+03:00"),
  });

  it("iş sayıları ve plan kartları", () => {
    expect(model.toplam).toBe(4);
    expect(model.tamamlanan).toBe(2);
    expect(model.ilerleme).toBe(50);
    expect(model.surer).toBe(true);
    expect(model.plan.map((k) => k.deger)).toEqual([
      "3",
      "4",
      "+2",
      "−1",
      "%50,0",
    ]);
  });

  it("ekip durumu: gecikmiş işi olan Geride, devamı ortalamanın altındaki Devam düşük", () => {
    expect(model.ekipler.map((e) => [e.ad, e.durum])).toEqual([
      ["Alfa", "Devam düşük"],
      ["Beta", "Geride"],
    ]);
  });

  it("plan, zaman ve kapanış kartlarında açıklama yazmaz (PO, 23 Aralık)", () => {
    for (const k of [...model.plan, ...model.zaman, ...model.kapanis])
      expect(k.alt).toBeUndefined();
    expect(model.kapanis[0]?.etiket).toBe("Hedeflenen");
  });

  it("plan kaydı yoksa başlangıç, eklenen ve çıkarılan Veri yok", () => {
    const m = sprintRaporuModeli({
      sprint: S5,
      uretim,
      plan: null,
      kartlar: null,
      devam: null,
      simdi: new Date("2026-12-20T12:00:00+03:00"),
    });
    expect(m.plan.slice(0, 4).map((k) => k.deger)).toEqual([
      null,
      "4",
      null,
      null,
    ]);
    expect(m.surer).toBe(false);
    expect(m.kapanis[3]?.etiket).toBe("Devreden");
  });
});
