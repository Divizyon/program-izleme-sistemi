import { describe, expect, it } from "vitest";

import {
  DUSUK_KATILIM_ESIGI,
  dusukKatilimli,
  dusukKatilimlilariSuz,
  dusukKatilimliSayisi,
  ekipKirilimi,
  katilimOrani,
  katilimToplamlari,
  OZET_METINLERI,
  type OzetEtkinligi,
} from "@/lib/etkinlik-katilim-ozeti";

/** Gerçekleşmiş, kesinleşmiş, sprint dışı, 10 kayıtlı etkinlik. */
function etkinlik(ek: Partial<OzetEtkinligi> = {}): OzetEtkinligi {
  return {
    id: "1",
    gerceklesti: true,
    kesinlesti: true,
    sprint: false,
    katilan: 5,
    kayit: 10,
    ...ek,
  };
}

function sprintEtkinligi(ek: Partial<OzetEtkinligi> = {}): OzetEtkinligi {
  return etkinlik({ sprint: true, kayit: null, ...ek });
}

const EKIPLER = new Map([
  ["1", "Zeytin"],
  ["2", "Çınar"],
  ["3", "Akasya"],
]);

describe("toplamlar", () => {
  it("toplam katılan, sprint ve sprint dışı ayrı", () => {
    const t = katilimToplamlari([
      etkinlik({ id: "1", katilan: 5 }),
      etkinlik({ id: "2", katilan: 3 }),
      sprintEtkinligi({ id: "3", katilan: 7 }),
    ]);
    expect(t).toMatchObject({
      gerceklesenVar: true,
      toplamKatilan: 15,
      sprintKatilan: 7,
      sprintDisiKatilan: 8,
    });
  });

  it("genel oran toplam katılan ÷ toplam kayıt (oranların ortalaması değil)", () => {
    const t = katilimToplamlari([
      etkinlik({ id: "1", katilan: 1, kayit: 10 }),
      etkinlik({ id: "2", katilan: 9, kayit: 30 }),
    ]);
    expect(t.sprintDisiKayit).toBe(40);
    expect(t.genelOran).toBe(25);
  });

  it("oran yalnızca gerçekleşen ve verisi kesinleşmiş etkinliklerden", () => {
    const t = katilimToplamlari([
      etkinlik({ id: "1", katilan: 5, kayit: 10 }),
      etkinlik({ id: "2", katilan: 1, kayit: 10, kesinlesti: false }),
      etkinlik({ id: "3", katilan: null, kayit: 10, gerceklesti: false }),
    ]);
    expect(t.sprintDisiKayit).toBe(10);
    expect(t.genelOran).toBe(50);
    expect(t.sprintDisiKatilan).toBe(6);
  });

  it("kaydı olmayan etkinlik oranın paydasına girmez", () => {
    const t = katilimToplamlari([
      etkinlik({ id: "1", katilan: 4, kayit: null }),
    ]);
    expect(t.genelOran).toBeNull();
    expect(t.sprintDisiKatilan).toBe(4);
  });

  it("gerçekleşen etkinlik yoksa boş durum", () => {
    const t = katilimToplamlari([
      etkinlik({ gerceklesti: false, katilan: null }),
    ]);
    expect(t.gerceklesenVar).toBe(false);
    expect(OZET_METINLERI.gerceklesenYok).toBe(
      "Bu dönemde gerçekleşen etkinlik yok",
    );
  });
});

describe("ekip kırılımı", () => {
  it("yalnızca sprint etkinliklerinde; ekip başına katılan, adına göre sıralı", () => {
    const k = ekipKirilimi(
      [
        sprintEtkinligi({
          id: "1",
          katilan: 3,
          katilanEkipleri: ["1", "2", "2"],
        }),
        sprintEtkinligi({ id: "2", katilan: 2, katilanEkipleri: ["3", "1"] }),
        etkinlik({ id: "3", katilan: 9 }),
      ],
      EKIPLER,
    );
    expect(k).toEqual({
      durum: "var",
      toplam: 5,
      satirlar: [
        { ekipId: "3", ad: "Akasya", katilan: 1 },
        { ekipId: "2", ad: "Çınar", katilan: 2 },
        { ekipId: "1", ad: "Zeytin", katilan: 2 },
      ],
    });
  });

  it("ekibi bilinmeyen 'Ekip bilgisi yok' satırında, en sonda, toplamdan düşmez", () => {
    const k = ekipKirilimi(
      [
        sprintEtkinligi({
          katilan: 4,
          katilanEkipleri: ["1", null, "99", "1"],
        }),
      ],
      EKIPLER,
    );
    if (k.durum !== "var") throw new Error(k.durum);
    expect(k.satirlar.at(-1)).toEqual({
      ekipId: null,
      ad: "Ekip bilgisi yok",
      katilan: 2,
    });
    expect(k.toplam).toBe(4);
  });

  it("satırların toplamı sprint katılan toplamına eşit", () => {
    const etkinlikler = [
      sprintEtkinligi({ id: "1", katilan: 3, katilanEkipleri: ["1", "2"] }),
      sprintEtkinligi({ id: "2", katilan: 1, katilanEkipleri: ["3", "1"] }),
    ];
    const k = ekipKirilimi(etkinlikler, EKIPLER);
    if (k.durum !== "var") throw new Error(k.durum);
    const satirToplami = k.satirlar.reduce((t, s) => t + s.katilan, 0);
    expect(satirToplami).toBe(k.toplam);
    expect(k.toplam).toBe(katilimToplamlari(etkinlikler).sprintKatilan);
  });

  it("gerçekleşmemiş sprint etkinliği sayılmaz", () => {
    const k = ekipKirilimi(
      [sprintEtkinligi({ gerceklesti: false, katilan: null })],
      EKIPLER,
    );
    expect(k).toEqual({ durum: "var", satirlar: [], toplam: 0 });
  });

  it("filtrede sprint etkinliği yoksa sprint_yok", () => {
    expect(ekipKirilimi([etkinlik()], EKIPLER)).toEqual({
      durum: "sprint_yok",
    });
    expect(OZET_METINLERI.sprintYok).toBe("Bu dönemde sprint etkinliği yok");
  });
});

describe("düşük katılım", () => {
  it("eşik tek yerde: %20 ve ekran metni ondan", () => {
    expect(DUSUK_KATILIM_ESIGI).toBe(20);
    expect(OZET_METINLERI.esik(DUSUK_KATILIM_ESIGI)).toBe(
      "Düşük katılım eşiği: %20",
    );
  });

  it("oran %20'nin altındaysa düşük katılım; tam %20'de değil", () => {
    expect(dusukKatilimli(etkinlik({ katilan: 1, kayit: 10 }))).toBe(true);
    expect(dusukKatilimli(etkinlik({ katilan: 2, kayit: 10 }))).toBe(false);
  });

  it('ekranda görünen oranla karşılaştırılır: %19,6 ("%20") düşük değil, %19,4 ("%19") düşük', () => {
    const e = etkinlik({ katilan: 49, kayit: 250 });
    expect(katilimOrani(e)).toBeCloseTo(19.6);
    expect(dusukKatilimli(e)).toBe(false);
    const f = etkinlik({ katilan: 97, kayit: 500 });
    expect(katilimOrani(f)).toBeCloseTo(19.4);
    expect(dusukKatilimli(f)).toBe(true);
  });

  it('yarım yüzde yukarı yuvarlanır: %19,5 ("%20") düşük değil', () => {
    expect(dusukKatilimli(etkinlik({ katilan: 39, kayit: 200 }))).toBe(false);
  });

  it("oranı hesaplanamayan ya da gerçekleşmemiş etkinlikte vurgu yok", () => {
    expect(dusukKatilimli(etkinlik({ katilan: 0, kayit: null }))).toBe(false);
    expect(dusukKatilimli(etkinlik({ katilan: 0, kayit: 0 }))).toBe(false);
    expect(dusukKatilimli(sprintEtkinligi({ katilan: 0 }))).toBe(false);
    expect(
      dusukKatilimli(etkinlik({ gerceklesti: false, katilan: null })),
    ).toBe(false);
  });

  it("verisi kesinleşmemiş etkinlikte vurgu yok", () => {
    expect(
      dusukKatilimli(etkinlik({ katilan: 0, kayit: 10, kesinlesti: false })),
    ).toBe(false);
  });

  it("eşik değişince kural da değişir", () => {
    expect(dusukKatilimli(etkinlik({ katilan: 2, kayit: 10 }), 25)).toBe(true);
  });

  it("plan özeti sayısı ve listeyi daraltma", () => {
    const liste = [
      etkinlik({ id: "1", katilan: 1, kayit: 10 }),
      etkinlik({ id: "2", katilan: 5, kayit: 10 }),
      etkinlik({ id: "3", katilan: 0, kayit: 8 }),
    ];
    expect(dusukKatilimliSayisi(liste)).toBe(2);
    expect(dusukKatilimlilariSuz(liste).map((e) => e.id)).toEqual(["1", "3"]);
  });

  it("düşük katılımlı etkinlik yoksa sayı 0", () => {
    expect(dusukKatilimliSayisi([etkinlik({ katilan: 9 })])).toBe(0);
    expect(dusukKatilimliSayisi([])).toBe(0);
  });
});
