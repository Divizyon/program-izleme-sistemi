import { describe, expect, it } from "vitest";

import {
  AY_TAMAMLANMADI,
  BU_AY_ICIN_VERI_YOK,
  SPRINT_DEVAM_EDIYOR,
  VERI_YOK,
  ayAdi,
  ayAraligi,
  ayDevamNotu,
  ayinIcindeMi,
  baslangicNotu,
  baslangicNotuMetni,
  gostergeMetni,
  raporAylari,
  raporVeriTarihi,
  seciliAy,
  sonrakiAy,
  sprintDevamNotu,
  veriOlmayanGostergeler,
  veriOlmayanUyarisi,
  veriTarihiMetni,
} from "./rapor-kurallari";

// Türkiye saati UTC+3: "2026-12-16T20:00:00+03:00".
const tr = (s: string) => new Date(`${s}+03:00`);

describe("ay sınırları (Europe/Istanbul)", () => {
  it("ayın 1'i 00:00 ayın içinde, bir önceki an önceki ayda", () => {
    expect(ayinIcindeMi(tr("2026-12-01T00:00:00"), "2026-12")).toBe(true);
    expect(ayinIcindeMi(tr("2026-11-30T23:59:59"), "2026-12")).toBe(false);
    // UTC'de hâlâ 30 Kasım, Türkiye'de 1 Aralık.
    expect(ayinIcindeMi(new Date("2026-11-30T21:00:00Z"), "2026-12")).toBe(
      true,
    );
  });

  it("son günü 23:59 ayın içinde, ertesi gün 00:00 sonraki ayda", () => {
    expect(ayinIcindeMi(tr("2026-12-31T23:59:59"), "2026-12")).toBe(true);
    expect(ayinIcindeMi(tr("2027-01-01T00:00:00"), "2026-12")).toBe(false);
  });

  it("ayAraligi ayın 1'i 00:00 ile son günü 23:59:59.999", () => {
    const { baslangic, bitis } = ayAraligi("2026-12");
    expect(baslangic.toISOString()).toBe("2026-11-30T21:00:00.000Z");
    expect(bitis.toISOString()).toBe("2026-12-31T20:59:59.999Z");
  });

  it("şubat artık yılda 29 gün", () => {
    expect(ayAraligi("2028-02").bitis.toISOString()).toBe(
      "2028-02-29T20:59:59.999Z",
    );
  });

  it("sonrakiAy yıl atlar; ayAdi Türkçe", () => {
    expect(sonrakiAy("2026-12")).toBe("2027-01");
    expect(ayAdi("2027-01")).toBe("Ocak 2027");
    expect(() => sonrakiAy("2026-13")).toThrow();
  });
});

describe("ay seçici", () => {
  it("başlangıç ayından bu aya kadar bütün aylar, en yeni üstte", () => {
    const aylar = raporAylari({
      veriBaslangici: "2026-12-02",
      simdi: tr("2027-02-10T12:00:00"),
    });
    expect(aylar.map((a) => a.ay)).toEqual(["2027-02", "2027-01", "2026-12"]);
    expect(aylar.every((a) => a.secilebilir && a.not === null)).toBe(true);
    expect(aylar[2]?.ad).toBe("Aralık 2026");
  });

  it("verisi olmayan ay seçilemez ve 'Bu ay için veri yok' notu alır", () => {
    const aylar = raporAylari({
      veriBaslangici: "2026-12-02",
      simdi: tr("2027-02-10T12:00:00"),
      veriAylari: new Set(["2026-12", "2027-02"]),
    });
    const ocak = aylar.find((a) => a.ay === "2027-01");
    expect(ocak).toMatchObject({
      secilebilir: false,
      not: BU_AY_ICIN_VERI_YOK,
    });
  });

  it("başlangıç bilinmiyorsa yalnız bu ay, seçilemez", () => {
    expect(
      raporAylari({ veriBaslangici: null, simdi: tr("2026-12-16T12:00:00") }),
    ).toEqual([
      {
        ay: "2026-12",
        ad: "Aralık 2026",
        secilebilir: false,
        not: BU_AY_ICIN_VERI_YOK,
      },
    ]);
  });

  it("ay sınırını Türkiye saatine göre çizer", () => {
    // UTC'de 31 Aralık 21:30, Türkiye'de 1 Ocak 00:30: Ocak listede.
    const aylar = raporAylari({
      veriBaslangici: "2026-12-02",
      simdi: new Date("2026-12-31T21:30:00Z"),
    });
    expect(aylar[0]?.ay).toBe("2027-01");
  });

  it("seçilen ay yalnızca listede ve seçilebilir ise kabul edilir", () => {
    const aylar = raporAylari({
      veriBaslangici: "2026-12-02",
      simdi: tr("2027-02-10T12:00:00"),
      veriAylari: new Set(["2026-12", "2027-02"]),
    });
    expect(seciliAy("2026-12", aylar)).toBe("2026-12");
    expect(seciliAy(["2027-02", "2026-12"], aylar)).toBe("2027-02");
    expect(seciliAy("2027-01", aylar)).toBeNull(); // veri yok
    expect(seciliAy("2026-11", aylar)).toBeNull(); // listede yok
    expect(seciliAy("x", aylar)).toBeNull();
    expect(seciliAy(undefined, aylar)).toBeNull();
  });
});

describe("veri yok", () => {
  it("veri gelmeyen gösterge 'Veri yok' yazar; 0 korunur", () => {
    expect(gostergeMetni({ durum: "yok" })).toBe(VERI_YOK);
    expect(gostergeMetni({ durum: "var", deger: "0" })).toBe("0");
  });

  it("veri olmayan göstergeler listelenir; diğerleri yerinde kalır", () => {
    const gostergeler = [
      { ad: "Devam oranı", okuma: { durum: "var", deger: "%82" } as const },
      { ad: "Talep sayısı", okuma: { durum: "yok" } as const },
      { ad: "360° ortalaması", okuma: { durum: "yok" } as const },
    ];
    const adlar = veriOlmayanGostergeler(gostergeler);
    expect(adlar).toEqual(["Talep sayısı", "360° ortalaması"]);
    expect(veriOlmayanUyarisi(adlar)).toBe(
      "Şu göstergeler için veri yok: Talep sayısı, 360° ortalaması.",
    );
    expect(veriOlmayanUyarisi([])).toBeNull();
  });
});

describe("devam eden dönem", () => {
  const veriTarihi = tr("2026-12-16T20:15:00");

  it("bitmemiş ay 'Ay tamamlanmadı' ve verinin tarihi", () => {
    expect(
      ayDevamNotu("2026-12", tr("2026-12-16T21:00:00"), veriTarihi),
    ).toEqual({
      metin: AY_TAMAMLANMADI,
      veriTarihi: "Verinin tarihi: 16.12.2026 20:15",
    });
  });

  it("ayın son günü 23:59'da ay hâlâ sürüyor; ertesi gün 00:00'da bitti", () => {
    expect(
      ayDevamNotu("2026-12", tr("2026-12-31T23:59:00"), veriTarihi),
    ).not.toBeNull();
    expect(
      ayDevamNotu("2026-12", tr("2027-01-01T00:00:00"), veriTarihi),
    ).toBeNull();
  });

  it("verinin tarihi bilinmiyorsa söylenir", () => {
    expect(veriTarihiMetni(null)).toBe("Verinin tarihi: bilinmiyor");
  });

  it("süren sprint 'Sprint devam ediyor'; bitiş gününden sonra yok", () => {
    const sprint = { bitis: "2026-12-20" };
    expect(
      sprintDevamNotu(sprint, tr("2026-12-20T23:59:00"), veriTarihi),
    ).toEqual({
      metin: SPRINT_DEVAM_EDIYOR,
      veriTarihi: "Verinin tarihi: 16.12.2026 20:15",
    });
    expect(
      sprintDevamNotu(sprint, tr("2026-12-21T00:00:00"), veriTarihi),
    ).toBeNull();
  });
});

describe("veri başlangıç notu", () => {
  it("ilk ay için not ve kapsanan aralık (ay bittiyse ay sonuna kadar)", () => {
    expect(
      baslangicNotu("2026-12", "2026-12-02", tr("2027-01-05T10:00:00")),
    ).toEqual({
      not: "Veri 2 Aralık'tan itibaren",
      aralik: "2–31 Aralık 2026",
    });
  });

  it("ay sürüyorsa aralık bugüne kadar", () => {
    expect(
      baslangicNotu("2026-12", "2026-12-02", tr("2026-12-16T10:00:00")),
    ).toEqual({
      not: "Veri 2 Aralık'tan itibaren",
      aralik: "2–16 Aralık 2026",
    });
  });

  it("başlangıç günü bugünse aralık tek gün", () => {
    expect(
      baslangicNotu("2026-12", "2026-12-02", tr("2026-12-02T10:00:00"))?.aralik,
    ).toBe("2 Aralık 2026");
  });

  it("sonraki aylarda, ayın 1'inde başladıysa ya da başlangıç bilinmiyorsa yok", () => {
    const simdi = tr("2027-02-10T10:00:00");
    expect(baslangicNotu("2027-01", "2026-12-02", simdi)).toBeNull();
    expect(baslangicNotu("2027-01", "2027-01-01", simdi)).toBeNull();
    expect(baslangicNotu("2027-01", null, simdi)).toBeNull();
  });

  it("ay adının eki ünlü uyumuna göre", () => {
    const simdi = tr("2027-12-31T10:00:00");
    expect(baslangicNotu("2027-09", "2027-09-15", simdi)?.not).toBe(
      "Veri 15 Eylül'den itibaren",
    );
    expect(baslangicNotu("2027-04", "2027-04-15", simdi)?.not).toBe(
      "Veri 15 Nisan'dan itibaren",
    );
  });

  it("geçersiz gün hata verir", () => {
    expect(() =>
      baslangicNotu("2026-02", "2026-02-30", tr("2026-03-01T00:00:00")),
    ).toThrow();
  });
});

describe("raporun verisinin tarihi", () => {
  it("kaynakların son güncellemelerinin en eskisi; satırı olmayan girmez", () => {
    expect(
      raporVeriTarihi([
        {
          finished_at: "2026-12-16T17:05:00Z",
          started_at: "2026-12-16T17:04:00Z",
        },
        null,
        { finished_at: null, started_at: "2026-12-16T15:00:00Z" },
      ])?.toISOString(),
    ).toBe("2026-12-16T15:00:00.000Z");
    expect(raporVeriTarihi([null, null])).toBeNull();
  });
});

describe("baslangicNotuMetni", () => {
  it("not ve kapsanan aralık tek satırda", () => {
    expect(
      baslangicNotuMetni({
        not: "Veri 20 Kasım'dan itibaren",
        aralik: "20–30 Kasım 2026",
      }),
    ).toBe(
      "Veri 20 Kasım'dan itibaren · Kapsanan tarih aralığı: 20–30 Kasım 2026",
    );
  });
});
