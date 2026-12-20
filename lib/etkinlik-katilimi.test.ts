import { describe, expect, it } from "vitest";

import {
  birOndalik,
  BOS_KATILIM,
  etkinlikKatilimlari,
  katilimGorunumu,
  katilimKesinlesti,
  type KatilimGirdisi,
  type KatilimKaydi,
  yuzdeMetni,
} from "./etkinlik-katilimi";

const kayit = (
  kisiId: string,
  durum: KatilimKaydi["durum"],
  ek: Partial<KatilimKaydi> = {},
): KatilimKaydi => ({ etkinlikId: "1", kisiId, eslesti: true, durum, ...ek });

/** Türkiye saati (UTC+3) ile an. */
const an = (s: string) => new Date(`${s}+03:00`);

describe("etkinlikKatilimlari", () => {
  it("katılan = Katıldı + Online; Mazeretli ve Katılmadı sayılmaz", () => {
    const m = etkinlikKatilimlari([
      kayit("a", "attended"),
      kayit("b", "online"),
      kayit("c", "excused"),
      kayit("d", "absent"),
    ]);
    expect(m.get("1")).toEqual({
      katilan: 2,
      eslesmeyen: 0,
      katilanEkipleri: [null, null],
    });
  });

  it("aynı kişi aynı etkinlikte birden çok kayıtla gelse de bir kez sayılır", () => {
    const m = etkinlikKatilimlari([
      kayit("a", "attended"),
      kayit("a", "attended"),
      kayit("a", "online"),
    ]);
    expect(m.get("1")?.katilan).toBe(1);
  });

  it("katılan başına etkinlik günündeki ekip taşınır; kişi kimliği taşınmaz (E10-T05)", () => {
    const m = etkinlikKatilimlari([
      kayit("a", "attended", { ekipId: "10" }),
      kayit("a", "online", { ekipId: "10" }),
      kayit("b", "online", { ekipId: null }),
      kayit("c", "attended", { ekipId: "11" }),
      kayit("d", "absent", { ekipId: "12" }),
    ]);
    expect(m.get("1")).toEqual({
      katilan: 3,
      eslesmeyen: 0,
      katilanEkipleri: ["10", null, "11"],
    });
  });

  it("aynı kişinin ilk kaydında ekip yoksa sonraki kayıttaki ekip alınır", () => {
    const m = etkinlikKatilimlari([
      kayit("a", "attended", { ekipId: null }),
      kayit("a", "attended", { ekipId: "10" }),
    ]);
    expect(m.get("1")?.katilanEkipleri).toEqual(["10"]);
  });

  it("eşleşmeyen kayıt katılana girmez, ayrı sayılır", () => {
    const m = etkinlikKatilimlari([
      kayit("a", "attended"),
      kayit("x", "attended", { eslesti: false }),
      kayit("x", "attended", { eslesti: false }),
      kayit("y", "absent", { eslesti: false }),
    ]);
    expect(m.get("1")).toEqual({
      katilan: 1,
      eslesmeyen: 2,
      katilanEkipleri: [null],
    });
  });

  it("etkinlikler ayrı sayılır", () => {
    const m = etkinlikKatilimlari([
      kayit("a", "attended"),
      kayit("a", "attended", { etkinlikId: "2" }),
      kayit("b", "absent", { etkinlikId: "3" }),
    ]);
    expect(m.get("1")?.katilan).toBe(1);
    expect(m.get("2")?.katilan).toBe(1);
    expect(m.get("3")).toBeUndefined();
  });
});

describe("katilimKesinlesti", () => {
  it("ertesi gün 23:59'a kadar kesinleşmez, sonra kesinleşir", () => {
    expect(katilimKesinlesti("2026-12-10", an("2026-12-11T23:59:59"))).toBe(
      false,
    );
    expect(katilimKesinlesti("2026-12-10", an("2026-12-12T00:00:00"))).toBe(
      true,
    );
  });
});

describe("katilimGorunumu", () => {
  const girdi = (ek: Partial<KatilimGirdisi> = {}): KatilimGirdisi => ({
    gun: "2026-12-10",
    gerceklesti: true,
    sprint: false,
    kayit: { durum: "var", sayi: 8 },
    katilim: { katilan: 6, eslesmeyen: 0, katilanEkipleri: [] },
    ...ek,
  });
  const kesin = an("2026-12-12T10:00:00");
  const kesinlesmemis = an("2026-12-11T12:00:00");

  it("kesinleşmiş etkinlikte oran = katılan ÷ kayıt olan, tam yüzde", () => {
    const g = katilimGorunumu(girdi(), kesin);
    expect(g.kayit).toEqual({ durum: "var", sayi: 8 });
    expect(g.katilan).toEqual({ durum: "sayi", sayi: 6 });
    expect(g.oran).toEqual({ durum: "yuzde", yuzde: 75 });
    expect(g.sayilar).toEqual({
      katilan: 6,
      kayit: 8,
      oran: 75,
      kesinlesti: true,
    });
  });

  it("oran bir ondalıkla tutulur: 49 ÷ 250 = %19,6 (PO kararı, #205)", () => {
    const g = katilimGorunumu(
      girdi({
        kayit: { durum: "var", sayi: 250 },
        katilim: { katilan: 49, eslesmeyen: 0, katilanEkipleri: [] },
      }),
      kesin,
    );
    expect(g.oran).toEqual({ durum: "yuzde", yuzde: 19.6 });
    expect(g.sayilar.oran).toBe(19.6);
  });

  it("oran %100'ü aşabilir", () => {
    const g = katilimGorunumu(
      girdi({ kayit: { durum: "var", sayi: 4 } }),
      kesin,
    );
    expect(g.oran).toEqual({ durum: "yuzde", yuzde: 150 });
  });

  it("kayıt yoksa oran yerine 'Kayıt yok'", () => {
    for (const k of [
      { durum: "kayit_yok" } as const,
      { durum: "var", sayi: 0 } as const,
    ]) {
      const g = katilimGorunumu(girdi({ kayit: k }), kesin);
      expect(g.kayit).toEqual({ durum: "kayit_yok" });
      expect(g.oran).toEqual({ durum: "kayit_yok" });
      expect(g.sayilar.oran).toBeNull();
    }
  });

  it("Luma bilinmiyorsa oran hesaplanmaz", () => {
    const g = katilimGorunumu(girdi({ kayit: { durum: "bilinmiyor" } }), kesin);
    expect(g.kayit).toEqual({ durum: "bilinmiyor" });
    expect(g.oran).toEqual({ durum: "bilinmiyor" });
    expect(g.katilan).toEqual({ durum: "sayi", sayi: 6 });
  });

  it("ertesi gün 23:59'a kadar katılan görünür, oran beklenir", () => {
    const g = katilimGorunumu(girdi(), kesinlesmemis);
    expect(g.katilan).toEqual({ durum: "sayi", sayi: 6 });
    expect(g.oran).toEqual({ durum: "kesinlesmedi" });
    expect(g.sayilar.kesinlesti).toBe(false);
  });

  it("kesinleşince hiç katılım kaydı yoksa katılan 0", () => {
    const g = katilimGorunumu(girdi({ katilim: BOS_KATILIM }), kesin);
    expect(g.katilan).toEqual({ durum: "sayi", sayi: 0 });
    expect(g.oran).toEqual({ durum: "yuzde", yuzde: 0 });
  });

  it("gerçekleşmemiş etkinlikte yalnızca kayıt; katılım 0 yazılmaz", () => {
    const g = katilimGorunumu(girdi({ gerceklesti: false }), kesin);
    expect(g.kayit).toEqual({ durum: "var", sayi: 8 });
    expect(g.katilan).toEqual({ durum: "gerceklesmedi" });
    expect(g.oran).toBeNull();
    expect(g.sayilar.katilan).toBeNull();
  });

  it("sprint etkinliğinde yalnızca katılan; kayıt ve oran yok", () => {
    const g = katilimGorunumu(girdi({ sprint: true }), kesin);
    expect(g.kayit).toBeNull();
    expect(g.oran).toBeNull();
    expect(g.katilan).toEqual({ durum: "sayi", sayi: 6 });
    expect(g.sayilar).toEqual({
      katilan: 6,
      kayit: null,
      oran: null,
      kesinlesti: true,
    });
  });

  it("eşleşmeyen sayısı uyarı için taşınır; yoksa 0", () => {
    expect(
      katilimGorunumu(
        girdi({ katilim: { katilan: 6, eslesmeyen: 2, katilanEkipleri: [] } }),
        kesin,
      ).eslesmeyen,
    ).toBe(2);
    expect(katilimGorunumu(girdi(), kesin).eslesmeyen).toBe(0);
  });
});

describe("birOndalik ve yuzdeMetni (#205)", () => {
  it("bir ondalığa yuvarlar", () => {
    expect(birOndalik(19.64)).toBe(19.6);
    expect(birOndalik(19.66)).toBe(19.7);
    expect(birOndalik((2 / 3) * 100)).toBe(66.7);
  });

  it("tr-TR, virgülle ve her zaman bir ondalıkla yazar", () => {
    expect(yuzdeMetni(19.6)).toBe("%19,6");
    expect(yuzdeMetni(20)).toBe("%20,0");
    expect(yuzdeMetni(150)).toBe("%150,0");
    expect(yuzdeMetni(1234.5)).toBe("%1.234,5");
  });
});

describe("katilimGorunumu · Günlük'te katılım kaydı yok", () => {
  it("gerçekleşmiş etkinlikte katılan 'Kayıt yok', 0 sayılmaz, oran yok", () => {
    const g = katilimGorunumu(
      {
        gun: "2026-12-19",
        gerceklesti: true,
        sprint: false,
        kayit: { durum: "var", sayi: 40 },
        katilim: null,
      },
      new Date("2026-12-21T12:00:00Z"),
    );
    expect(g.katilan).toEqual({ durum: "kayit_yok" });
    expect(g.oran).toBeNull();
    expect(g.sayilar.katilan).toBeNull();
  });
});
