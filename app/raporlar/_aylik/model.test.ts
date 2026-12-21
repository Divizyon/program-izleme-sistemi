import { describe, expect, it } from "vitest";

import type { OranGunu } from "@/lib/gunluk-aktiflik-orani";

import type { EkranEtkinligi } from "@/features/etkinlikler/etkinlikler";

import {
  arsivAylari,
  ayAdi,
  ayGunleri,
  ayiOku,
  ayKaydir,
  aylikRaporModeli,
  dokumDurumu,
  type AylikRaporGirdisi,
} from "./model";

const SIMDI = new Date("2026-12-20T12:00:00+03:00");

function etkinlik(
  id: string,
  gun: string,
  ek: Partial<EkranEtkinligi> = {},
): EkranEtkinligi {
  return {
    id,
    gun,
    ad: `Etkinlik ${id}`,
    turAdi: "Program günü",
    turKodu: null,
    turGrubu: "sprint",
    baslangicAni: `${gun}T09:30:00+03:00`,
    bitisAni: `${gun}T17:00:00+03:00`,
    tarihMetni: gun,
    baslangicSaati: "09:30",
    bitisSaati: "17:00",
    kayit: { durum: "bilinmiyor" },
    katilim: { katilan: 10, eslesmeyen: 0, katilanEkipleri: [] },
    ...ek,
  };
}

function gun(g: string, kisi: number, payda: number): OranGunu {
  return {
    gun: g,
    gelecek: false,
    kisiSayisi: kisi,
    payda,
    oran: (kisi / payda) * 100,
  };
}

function girdi(ek: Partial<AylikRaporGirdisi> = {}): AylikRaporGirdisi {
  return {
    ay: "2026-12",
    simdi: SIMDI,
    bugun: "2026-12-20",
    aktiflik: null,
    urun: null,
    etkinlikler: [],
    ekip: null,
    ...ek,
  };
}

describe("ay yardımcıları", () => {
  it("ayın ilk ve son günü, ad ve kaydırma", () => {
    expect(ayGunleri("2026-12")).toEqual({
      ilk: "2026-12-01",
      son: "2026-12-31",
    });
    expect(ayGunleri("2027-02")).toEqual({
      ilk: "2027-02-01",
      son: "2027-02-28",
    });
    expect(ayAdi("2026-12")).toBe("Aralık 2026");
    expect(ayKaydir("2026-12", 1)).toBe("2027-01");
    expect(ayKaydir("2026-01", -1)).toBe("2025-12");
  });

  it("adresteki ay aralığın dışındaysa ya da geçersizse bulunulan ay", () => {
    const aralik = { ilk: "2026-11", son: "2026-12" };
    expect(ayiOku("2026-11", aralik)).toBe("2026-11");
    expect(ayiOku("2026-10", aralik)).toBe("2026-12");
    expect(ayiOku("2027-01", aralik)).toBe("2026-12");
    expect(ayiOku("aralik", aralik)).toBe("2026-12");
    expect(ayiOku(undefined, aralik)).toBe("2026-12");
    expect(ayiOku(["2026-11", "2026-12"], aralik)).toBe("2026-11");
  });
});

describe("etkinlik dökümü", () => {
  it("gerçekleşmiş etkinlikte katılım kaydı yoksa Kayıt yok", () => {
    expect(dokumDurumu(etkinlik("a", "2026-12-18"), SIMDI)).toBe("gerceklesti");
    expect(
      dokumDurumu(etkinlik("b", "2026-12-19", { katilim: null }), SIMDI),
    ).toBe("kayit_yok");
    expect(
      dokumDurumu(etkinlik("c", "2026-12-22", { katilim: null }), SIMDI),
    ).toBe("planlandi");
  });

  it("yalnız seçilen ayın etkinlikleri; planlanan, gerçekleşen ve türler", () => {
    const m = aylikRaporModeli(
      girdi({
        etkinlikler: [
          etkinlik("kasim", "2026-11-30"),
          etkinlik("1", "2026-12-02"),
          etkinlik("2", "2026-12-19", { katilim: null, turGrubu: "diger" }),
          etkinlik("3", "2026-12-22", { turGrubu: "ders" }),
        ],
      }),
    );
    expect(m.dokum.map((d) => d.id)).toEqual(["1", "2", "3"]);
    expect(m.plan.planlanan).toBe(3);
    expect(m.plan.gerceklesen).toBe(2);
    expect(m.plan.yuzde).toBe(66.7);
    expect(m.plan.turler.find((t) => t.kod === "ders")).toMatchObject({
      planlanan: 1,
      gerceklesen: 0,
    });
    expect(m.kartlar[2]).toMatchObject({
      etiket: "Gerçekleşen etkinlik",
      deger: "2",
      ek: "/ 3",
    });
    expect(m.plan.not).toBe("20.12.2026 itibarıyla");
  });

  it("geçmiş ay tamamlandı der; aralıkta bugünün notu yok", () => {
    const m = aylikRaporModeli(
      girdi({ ay: "2026-11", etkinlikler: [etkinlik("k", "2026-11-30")] }),
    );
    expect(m.plan.not).toBe("Ay tamamlandı");
    expect(m.aralik).toBe("1 – 30 Kasım 2026");
    expect(aylikRaporModeli(girdi()).aralik).toBe(
      "1 – 31 Aralık 2026 · 20.12.2026 itibarıyla",
    );
  });
});

describe("aktif katılımcı", () => {
  it("ayın gerçekleşmiş son beş program günü; son gün kartta", () => {
    const m = aylikRaporModeli(
      girdi({
        aktiflik: [
          gun("2026-11-30", 40, 46),
          gun("2026-12-11", 33, 46),
          gun("2026-12-14", 30, 46),
          gun("2026-12-15", 35, 46),
          gun("2026-12-16", 32, 46),
          gun("2026-12-17", 35, 46),
          gun("2026-12-18", 30, 46),
          {
            gun: "2026-12-21",
            gelecek: true,
            kisiSayisi: null,
            payda: null,
            oran: null,
          },
        ],
      }),
    );
    expect(m.aktif?.gunler.map((g) => g.kisi)).toEqual([30, 35, 32, 35, 30]);
    expect(m.aktif?.son).toMatchObject({ gun: "18 Ara", kisi: 30, payda: 46 });
    expect(m.kartlar[0]).toMatchObject({ deger: "30", ek: "/ 46" });
    expect(m.kartlar[0].alt).toBe("18 Ara program günü · %65,2");
  });

  it("veri yoksa kart Veri yok, ay boşsa rapor yok", () => {
    const m = aylikRaporModeli(girdi());
    expect(m.aktif).toBeNull();
    expect(m.kartlar[0].deger).toBeNull();
    expect(m.veriVar).toBe(false);
  });
});

describe("çıkan ürün", () => {
  it("program dönemi hedefi ve yüzdesi", () => {
    const m = aylikRaporModeli(
      girdi({
        urun: {
          gerceklesen: 9,
          hedef: 3,
          hedefMetni: "",
          tamamlanmaYuzdesi: 300,
        },
      }),
    );
    expect(m.kartlar[1]).toMatchObject({
      deger: "9",
      ek: "/ Hedef 3",
      alt: "Program dönemi · hedefin %300'i",
    });
  });
});

describe("ekiplerin etkinlik katılımı", () => {
  const ekipGirdisi = {
    bugun: "2026-12-20",
    programBaslangic: "2026-12-01",
    ekipler: [
      { id: "a", ad: "Ekip A" },
      { id: "b", ad: "Ekip B" },
    ],
    uyelikler: [
      { ekipId: "a", katilimciId: "k1", giris: "2026-12-01", cikis: null },
      { ekipId: "a", katilimciId: "k2", giris: "2026-12-01", cikis: null },
      { ekipId: "b", katilimciId: "k3", giris: "2026-12-01", cikis: null },
    ],
    etkinlikler: [
      { id: "e1", gun: "2026-12-08", senkronBasarili: true },
      { id: "e2", gun: "2026-12-15", senkronBasarili: true },
    ],
    kayitlar: [
      { etkinlikId: "e1", katilimciId: "k1", durum: "attended" as const },
      { etkinlikId: "e1", katilimciId: "k2", durum: "attended" as const },
      { etkinlikId: "e1", katilimciId: "k3", durum: "absent" as const },
      { etkinlikId: "e2", katilimciId: "k1", durum: "attended" as const },
      { etkinlikId: "e2", katilimciId: "k2", durum: "absent" as const },
      { etkinlikId: "e2", katilimciId: "k3", durum: "attended" as const },
    ],
  };

  it("haftalar, son iki haftanın farkı ve program ortalaması", () => {
    const m = aylikRaporModeli(girdi({ ekip: ekipGirdisi }));
    expect(m.seyir?.etiketler).toEqual(["30 Kas", "7 Ara", "14 Ara"]);
    expect(m.seyir?.sonDevamEdiyor).toBe(true);
    expect(m.karsilastirma?.onceki).toBe("7 Ara");
    expect(m.karsilastirma?.son).toBe("14 Ara");
    const a = m.karsilastirma?.satirlar.find((s) => s.id === "a");
    expect(a).toMatchObject({ onceki: 100, son: 50, fark: -50 });
    expect(m.karsilastirma?.program).toMatchObject({ fark: 0 });
    expect(m.kartlar[3].alt).toBe("Program ortalaması · 14 Ara haftası");
  });
});

describe("arsivAylari", () => {
  it("aralıktaki aylar, en yenisi üstte; yıl geçişinde de", () => {
    expect(arsivAylari({ ilk: "2026-11", son: "2027-02" })).toEqual([
      "2027-02",
      "2027-01",
      "2026-12",
      "2026-11",
    ]);
    expect(arsivAylari({ ilk: "2026-12", son: "2026-12" })).toEqual([
      "2026-12",
    ]);
  });
});
