import { describe, expect, it } from "vitest";

import type { Durum } from "./kritik-filtresi";
import {
  type OrtakFiltre,
  ORTAK_FILTRE_VARSAYILAN,
  ekipSeciliMi,
  filtreyiDegistir,
  gecerliGun,
  ortakFiltreSorgusu,
  ortakFiltreyiOku,
  ortakFiltreyiUygula,
  programGunleriniSuz,
  sorgudakiSiralama,
  tarihAraligindaMi,
  varsayilanMi,
} from "./ortak-filtre";

type Alan = "ad" | "oran";

interface Satir {
  ad: string;
  ekip: string | null;
  oran: number | null;
  durum: Durum | null;
}

const secenekler = {
  ekipler: ["Ekip A", "Ekip B", "Ekip C"],
  siralamaAlanlari: ["ad", "oran"] as const satisfies readonly Alan[],
};

const satirlar: Satir[] = [
  { ad: "Zeynep", ekip: "Ekip A", oran: 90, durum: "normal" },
  { ad: "Ali", ekip: "Ekip B", oran: 60, durum: "kritik" },
  { ad: "Çağrı", ekip: "Ekip A", oran: 75, durum: "sinirda" },
  { ad: "Deniz", ekip: "Ekip C", oran: null, durum: null },
  { ad: "Burak", ekip: null, oran: 50, durum: "kritik" },
];

const okuyucular = {
  ekip: (s: Satir) => s.ekip,
  durum: (s: Satir) => s.durum,
  siralama: { ad: (s: Satir) => s.ad, oran: (s: Satir) => s.oran },
};

const adlar = (liste: readonly Satir[]) => liste.map((s) => s.ad);

describe("ortakFiltreyiOku · varsayılanlar", () => {
  // Tamamlanma koşulu: ilk açılışta varsayılanlar seçili.
  it("adreste filtre yokken Ekip = Tümü, Tarih = Tüm Program, Devam = Kapalı", () => {
    const filtre = ortakFiltreyiOku({}, secenekler);
    expect(filtre).toEqual({
      ekipler: [],
      tarih: { tur: "tum-program" },
      devamFiltresi: false,
      siralama: null,
    });
    expect(filtre).toEqual(ORTAK_FILTRE_VARSAYILAN);
    expect(varsayilanMi(filtre)).toBe(true);
  });

  it("ilk açılışta bütün satırlar gelen sırayla görünür", () => {
    const filtre = ortakFiltreyiOku({}, secenekler);
    expect(ortakFiltreyiUygula(satirlar, filtre, okuyucular)).toEqual(satirlar);
  });

  it("geçersiz değerler o filtrenin varsayılanına düşer", () => {
    const filtre = ortakFiltreyiOku(
      {
        ekip: "Olmayan",
        baslangic: "2026-13-01",
        bitis: "2026-12-01",
        devam: "evet",
        sirala: "parola",
        yon: "yukari",
      },
      secenekler,
    );
    expect(filtre).toEqual(ORTAK_FILTRE_VARSAYILAN);
  });
});

describe("ortakFiltreyiOku · değerler", () => {
  it("tek ekip ve birden fazla ekip seçilebilir; bilinmeyen ekip atılır", () => {
    expect(ortakFiltreyiOku({ ekip: "Ekip B" }, secenekler).ekipler).toEqual([
      "Ekip B",
    ]);
    expect(
      ortakFiltreyiOku(
        { ekip: ["Ekip C", "Ekip A", "Ekip C", "Yok"] },
        secenekler,
      ).ekipler,
    ).toEqual(["Ekip A", "Ekip C"]);
  });

  it("bütün ekipler seçiliyse Tümü sayılır", () => {
    expect(
      ortakFiltreyiOku({ ekip: ["Ekip A", "Ekip B", "Ekip C"] }, secenekler)
        .ekipler,
    ).toEqual([]);
  });

  it("tarih aralığı: iki uç geçerli ve sıralıysa aralık, değilse Tüm Program", () => {
    expect(
      ortakFiltreyiOku(
        { baslangic: "2026-11-02", bitis: "2026-11-08" },
        secenekler,
      ).tarih,
    ).toEqual({ tur: "aralik", baslangic: "2026-11-02", bitis: "2026-11-08" });
    expect(
      ortakFiltreyiOku(
        { baslangic: "2026-11-08", bitis: "2026-11-02" },
        secenekler,
      ).tarih,
    ).toEqual({ tur: "tum-program" });
    expect(
      ortakFiltreyiOku({ baslangic: "2026-11-02" }, secenekler).tarih,
    ).toEqual({ tur: "tum-program" });
  });

  it("devam=kritik devam filtresini açar", () => {
    expect(
      ortakFiltreyiOku({ devam: "kritik" }, secenekler).devamFiltresi,
    ).toBe(true);
  });

  it("sıralama: izinli alan ve yön; yön yoksa artan", () => {
    expect(
      ortakFiltreyiOku({ sirala: "oran", yon: "azalan" }, secenekler).siralama,
    ).toEqual({ alan: "oran", yon: "azalan" });
    expect(ortakFiltreyiOku({ sirala: "ad" }, secenekler).siralama).toEqual({
      alan: "ad",
      yon: "artan",
    });
    expect(
      ortakFiltreyiOku({ sirala: "oran" }, { ekipler: [] }).siralama,
    ).toBeNull();
  });
});

describe("sorgudakiSiralama (T-0.16)", () => {
  const alanlar = ["ad", "oran"] as const;

  it("ortakFiltreyiOku ile aynı kural: izinli alan, yön yoksa artan", () => {
    expect(
      sorgudakiSiralama(new URLSearchParams("sirala=oran&yon=azalan"), alanlar),
    ).toEqual({ alan: "oran", yon: "azalan" });
    expect(
      sorgudakiSiralama(new URLSearchParams("ekip=A&sirala=ad"), alanlar),
    ).toEqual({ alan: "ad", yon: "artan" });
  });

  it("sıralama yoksa ya da alan izinli değilse null", () => {
    expect(
      sorgudakiSiralama(new URLSearchParams("ekip=A"), alanlar),
    ).toBeNull();
    expect(
      sorgudakiSiralama(new URLSearchParams("sirala=parola"), alanlar),
    ).toBeNull();
  });
});

describe("ortakFiltreSorgusu", () => {
  it("varsayılan filtre boş sorgu verir", () => {
    expect(ortakFiltreSorgusu(ORTAK_FILTRE_VARSAYILAN)).toBe("");
  });

  it("adres gidiş-dönüşünde aynı filtre çıkar", () => {
    const filtre: OrtakFiltre<Alan> = {
      ekipler: ["Ekip A", "Ekip C"],
      tarih: { tur: "aralik", baslangic: "2026-11-02", bitis: "2026-11-08" },
      devamFiltresi: true,
      siralama: { alan: "oran", yon: "azalan" },
    };
    const sorgu = new URLSearchParams(ortakFiltreSorgusu(filtre));
    const parametreler = {
      ekip: sorgu.getAll("ekip"),
      baslangic: sorgu.get("baslangic") ?? undefined,
      bitis: sorgu.get("bitis") ?? undefined,
      devam: sorgu.get("devam") ?? undefined,
      sirala: sorgu.get("sirala") ?? undefined,
      yon: sorgu.get("yon") ?? undefined,
    };
    expect(ortakFiltreyiOku(parametreler, secenekler)).toEqual(filtre);
  });
});

describe("filtreyiDegistir", () => {
  it("yalnızca verilen filtreyi değiştirir, girdiyi değiştirmez", () => {
    const once = ortakFiltreyiOku({ ekip: "Ekip A" }, secenekler);
    const sonra = filtreyiDegistir(once, { devamFiltresi: true });
    expect(sonra).toEqual({ ...once, devamFiltresi: true });
    expect(once.devamFiltresi).toBe(false);
  });
});

describe("ortakFiltreyiUygula", () => {
  it("ekip filtresi: seçili ekipler kalır, ekibi olmayan satır çıkar", () => {
    const filtre = ortakFiltreyiOku({ ekip: ["Ekip A", "Ekip C"] }, secenekler);
    expect(adlar(ortakFiltreyiUygula(satirlar, filtre, okuyucular))).toEqual([
      "Zeynep",
      "Çağrı",
      "Deniz",
    ]);
    expect(ekipSeciliMi(filtre, null)).toBe(false);
  });

  it("devam filtresi açıkken Kritik ve Sınırda kalır (T-28.1 kuralı)", () => {
    const filtre = ortakFiltreyiOku({ devam: "kritik" }, secenekler);
    expect(adlar(ortakFiltreyiUygula(satirlar, filtre, okuyucular))).toEqual([
      "Ali",
      "Çağrı",
      "Burak",
    ]);
  });

  it("durum okuyucusu olmayan bileşene devam filtresi uygulanmaz", () => {
    const filtre = ortakFiltreyiOku({ devam: "kritik" }, secenekler);
    expect(
      ortakFiltreyiUygula(satirlar, filtre, { ekip: (s) => s.ekip }),
    ).toHaveLength(satirlar.length);
  });

  it("sıralama Türkçe alfabeye göre; azalan yön ters çevirir", () => {
    const artan = ortakFiltreyiOku({ sirala: "ad" }, secenekler);
    expect(adlar(ortakFiltreyiUygula(satirlar, artan, okuyucular))).toEqual([
      "Ali",
      "Burak",
      "Çağrı",
      "Deniz",
      "Zeynep",
    ]);
  });

  it("sayısal sıralamada değeri olmayan satır her yönde sonda kalır", () => {
    const azalan = ortakFiltreyiOku(
      { sirala: "oran", yon: "azalan" },
      secenekler,
    );
    expect(adlar(ortakFiltreyiUygula(satirlar, azalan, okuyucular))).toEqual([
      "Zeynep",
      "Çağrı",
      "Ali",
      "Burak",
      "Deniz",
    ]);
    const artan = ortakFiltreyiOku({ sirala: "oran" }, secenekler);
    expect(adlar(ortakFiltreyiUygula(satirlar, artan, okuyucular)).at(-1)).toBe(
      "Deniz",
    );
  });

  it("satırları ve gelen listeyi değiştirmez", () => {
    const kopya = [...satirlar];
    const filtre = ortakFiltreyiOku(
      { devam: "kritik", sirala: "ad" },
      secenekler,
    );
    const sonuc = ortakFiltreyiUygula(satirlar, filtre, okuyucular);
    expect(satirlar).toEqual(kopya);
    expect(sonuc[0]).toBe(satirlar[1]);
  });
});

describe("tarih filtresi", () => {
  const gunler = ["2026-11-02", "2026-11-03", "2026-11-09", "2026-11-10"];

  it("Tüm Program bütün günleri bırakır", () => {
    expect(programGunleriniSuz(ORTAK_FILTRE_VARSAYILAN, gunler)).toEqual(
      gunler,
    );
  });

  it("aralık iki ucu dahil süzer", () => {
    const filtre = ortakFiltreyiOku(
      { baslangic: "2026-11-03", bitis: "2026-11-09" },
      secenekler,
    );
    expect(programGunleriniSuz(filtre, gunler)).toEqual([
      "2026-11-03",
      "2026-11-09",
    ]);
    expect(tarihAraligindaMi(filtre, "2026-11-10")).toBe(false);
  });

  it("gecerliGun takvimde olmayan günü reddeder", () => {
    expect(gecerliGun("2026-02-28")).toBe(true);
    expect(gecerliGun("2026-02-30")).toBe(false);
    expect(gecerliGun("2026-2-3")).toBe(false);
  });
});

// Tamamlanma koşulu: bir filtre değişince ekrandaki tüm bileşenler aynı anda
// güncelleniyor. Bileşenler kendi filtre durumunu tutmaz; hepsi aynı
// ortakFiltreyiOku sonucundan beslenir.
describe("tek durumdan beslenen bileşenler", () => {
  function sayfa(parametreler: Record<string, string | string[]>) {
    const filtre = ortakFiltreyiOku(parametreler, secenekler);
    const tablo = ortakFiltreyiUygula(satirlar, filtre, okuyucular);
    const kart = {
      kisi: tablo.length,
      kritik: tablo.filter((s) => s.durum === "kritik").length,
    };
    const grafik = Object.groupBy(tablo, (s) => s.ekip ?? "—");
    return { tablo: adlar(tablo), kart, grafikEkipleri: Object.keys(grafik) };
  }

  it("ekip değişince tablo, kart ve grafik birlikte değişir", () => {
    const once = sayfa({});
    const sonra = sayfa({ ekip: "Ekip A" });
    expect(once.kart.kisi).toBe(5);
    expect(sonra.tablo).toEqual(["Zeynep", "Çağrı"]);
    expect(sonra.kart).toEqual({ kisi: 2, kritik: 0 });
    expect(sonra.grafikEkipleri).toEqual(["Ekip A"]);
  });

  it("devam filtresi açılınca bütün bileşenler aynı satırları görür", () => {
    const { tablo, kart, grafikEkipleri } = sayfa({ devam: "kritik" });
    expect(tablo).toEqual(["Ali", "Çağrı", "Burak"]);
    expect(kart).toEqual({ kisi: 3, kritik: 2 });
    expect(grafikEkipleri).toEqual(["Ekip B", "Ekip A", "—"]);
  });
});
