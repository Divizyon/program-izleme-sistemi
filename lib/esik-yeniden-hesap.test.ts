import { describe, expect, it } from "vitest";

import {
  durumlariHesapla,
  esikDegisinceDegisenler,
  gecerliEsikKayitlardan,
} from "./esik-yeniden-hesap";
import { VARSAYILAN_KRITIK_ESIK } from "./kritik-esik";

const ekipler = [
  { id: "ekip-a", oran: 75 },
  { id: "ekip-b", oran: 79.4 },
  { id: "ekip-c", oran: 80 },
  { id: "ekip-d", oran: 90 },
  { id: "ekip-e", oran: null },
];

describe("durumlariHesapla", () => {
  it("her satıra T-26.0 kuralıyla durum ekler", () => {
    const sonuc = durumlariHesapla(ekipler, 80);
    expect(sonuc.map((s) => [s.id, s.durum])).toEqual([
      ["ekip-a", "kritik"],
      ["ekip-b", "kritik"],
      ["ekip-c", "sinirda"],
      ["ekip-d", "normal"],
      ["ekip-e", null],
    ]);
  });

  it("eşik değişince aynı oranlar yeni durum alır", () => {
    const sonuc = durumlariHesapla(ekipler, 75);
    expect(sonuc.map((s) => s.durum)).toEqual([
      "sinirda",
      "normal",
      "normal",
      "normal",
      null,
    ]);
  });

  it("katılımcı satırlarıyla da çalışır ve diğer alanları korur", () => {
    const katilimcilar = [{ katilimciId: "k1", ad: "Test Kişi", oran: 60 }];
    expect(durumlariHesapla(katilimcilar, 70)).toEqual([
      { katilimciId: "k1", ad: "Test Kişi", oran: 60, durum: "kritik" },
    ]);
  });

  it("satırda eski durum varsa yeni eşikle ezilir", () => {
    const eski = [{ oran: 79, durum: "kritik" as const }];
    expect(durumlariHesapla(eski, 79)[0].durum).toBe("sinirda");
  });

  it("girdiyi değiştirmez, sırayı korur", () => {
    const girdi = ekipler.map((e) => ({ ...e }));
    const sonuc = durumlariHesapla(girdi, 80);
    expect(girdi).toEqual(ekipler);
    expect(sonuc.map((s) => s.id)).toEqual(ekipler.map((e) => e.id));
    expect(sonuc[0]).not.toBe(girdi[0]);
  });

  it("boş listede boş döner", () => {
    expect(durumlariHesapla([], 80)).toEqual([]);
  });
});

describe("esikDegisinceDegisenler", () => {
  // Task'taki tamamlanma koşulu
  it("eşik düşürülünce önceden Kritik olan ekip Sınırda ya da Normal'e geçer", () => {
    const degisenler = esikDegisinceDegisenler(ekipler, 80, 75);
    expect(degisenler.map((d) => [d.satir.id, d.onceki, d.yeni])).toEqual([
      ["ekip-a", "kritik", "sinirda"],
      ["ekip-b", "kritik", "normal"],
      ["ekip-c", "sinirda", "normal"],
    ]);
  });

  it("eşik yükseltilince Normal olan ekip Sınırda ya da Kritik'e geçer", () => {
    const degisenler = esikDegisinceDegisenler(ekipler, 80, 90);
    expect(degisenler.map((d) => [d.satir.id, d.onceki, d.yeni])).toEqual([
      ["ekip-c", "sinirda", "kritik"],
      ["ekip-d", "normal", "sinirda"],
    ]);
  });

  it("eşik aynıysa hiçbir satır değişmez", () => {
    expect(esikDegisinceDegisenler(ekipler, 80, 80)).toEqual([]);
  });

  it("oranı olmayan satır listede çıkmaz", () => {
    const ids = esikDegisinceDegisenler(ekipler, 0, 100).map((d) => d.satir.id);
    expect(ids).not.toContain("ekip-e");
  });
});

describe("gecerliEsikKayitlardan", () => {
  it("set_at eşitse id'si büyük olan geçerlidir (sıradan bağımsız)", () => {
    const ayniAn = "2026-12-08T11:00:00+00:00";
    const a = { id: 41, value: 70, set_at: ayniAn };
    const b = { id: 42, value: 85, set_at: ayniAn };
    expect(gecerliEsikKayitlardan([a, b])).toBe(85);
    expect(gecerliEsikKayitlardan([b, a])).toBe(85);
  });

  it("set_at'e göre en son satırın değerini alır (sıradan bağımsız)", () => {
    const kayitlar = [
      { id: 1, value: 70, set_at: "2026-12-08T09:00:00+00:00" },
      { id: 2, value: 85, set_at: "2026-12-08T11:00:00+00:00" },
      { id: 3, value: 60, set_at: "2026-12-07T15:00:00+00:00" },
    ];
    expect(gecerliEsikKayitlardan(kayitlar)).toBe(85);
  });

  it("hiç kayıt yokken varsayılanı döner", () => {
    expect(gecerliEsikKayitlardan([])).toBe(VARSAYILAN_KRITIK_ESIK);
  });

  it("en son kayıt bozuksa varsayılanı döner", () => {
    const kayitlar = [
      { id: 4, value: 70, set_at: "2026-12-08T09:00:00+00:00" },
      { id: 5, value: 85.5, set_at: "2026-12-08T11:00:00+00:00" },
    ];
    expect(gecerliEsikKayitlardan(kayitlar)).toBe(VARSAYILAN_KRITIK_ESIK);
  });

  it("tarihi okunamayan kaydı atlar", () => {
    const kayitlar = [
      { id: 6, value: 70, set_at: "2026-12-08T09:00:00+00:00" },
      { id: 7, value: 90, set_at: "tarih değil" },
    ];
    expect(gecerliEsikKayitlardan(kayitlar)).toBe(70);
  });

  it("0 ve 100 uçlarını geçerli sayar", () => {
    expect(
      gecerliEsikKayitlardan([
        { id: 8, value: 0, set_at: "2026-12-08T09:00:00Z" },
      ]),
    ).toBe(0);
    expect(
      gecerliEsikKayitlardan([
        { id: 9, value: 100, set_at: "2026-12-08T09:00:00Z" },
      ]),
    ).toBe(100);
  });
});
