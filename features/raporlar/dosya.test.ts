import { describe, expect, it } from "vitest";

import { BILINMIYOR } from "@/lib/rapor-dosyasi";

import {
  raporDosyasiModeli,
  raporIstegiSemasi,
  raporProgramAdi,
  type RaporIstegi,
  type SunucuBilgisi,
} from "./dosya";

const tr = (s: string) => new Date(`${s}+03:00`);

const programlar = [
  {
    id: 1,
    ad: "Program 2026 Güz",
    baslangic: "2026-09-01",
    bitis: "2027-01-31",
  },
  {
    id: 2,
    ad: "Program 2026 Bahar",
    baslangic: "2026-02-01",
    bitis: "2026-06-30",
  },
];

const sunucu: SunucuBilgisi = {
  simdi: tr("2026-12-17T10:00:00"),
  veriTarihi: tr("2026-12-17T09:15:00"),
  veriBaslangici: null,
  direktorAdi: "Örnek Direktör",
  programlar,
};

const aylik: RaporIstegi = {
  tur: "aylik",
  bicim: "xlsx",
  ay: "2026-12",
  gostergeler: [
    {
      ad: "Devam oranı",
      deger: "%82",
      birim: "%",
      kaynak: "gunluk.v1",
      aciklama: "",
      degisim: "",
    },
    {
      ad: "Talep sayısı",
      deger: null,
      birim: "adet",
      kaynak: "gunluk.t1",
      aciklama: "",
      degisim: "",
    },
  ],
};

const sprint: RaporIstegi = {
  tur: "sprint",
  bicim: "pdf",
  sprint: { ad: "Sprint 4", baslangic: "2026-12-07", bitis: "2026-12-20" },
  bolumler: [{ baslik: "İşler", satirlar: [["Planlanan iş", "42"]] }],
  ekipler: [{ ekip: "Ekip A", planlanan: 10, tamamlanan: 7, bekleyen: 3 }],
};

function tamam(istek: RaporIstegi, s = sunucu) {
  const sonuc = raporDosyasiModeli(istek, s);
  if (sonuc.durum !== "tamam") throw new Error(sonuc.neden);
  return sonuc.dosya;
}

describe("istek şeması", () => {
  it("biçimsiz, göstergesiz ya da bilinmeyen biçimli istek geçmez", () => {
    expect(raporIstegiSemasi.safeParse(aylik).success).toBe(true);
    expect(raporIstegiSemasi.safeParse({ ...aylik, bicim: "" }).success).toBe(
      false,
    );
    expect(
      raporIstegiSemasi.safeParse({ ...aylik, bicim: "csv" }).success,
    ).toBe(false);
    expect(
      raporIstegiSemasi.safeParse({ ...aylik, gostergeler: [] }).success,
    ).toBe(false);
    expect(
      raporIstegiSemasi.safeParse({ ...aylik, ay: "2026-13" }).success,
    ).toBe(false);
  });
});

describe("aylık rapor modeli", () => {
  it("değeri gelmeyen gösterge 'Veri yok'; uyarı ve 'Ay tamamlanmadı' notlarda", () => {
    const d = tamam(aylik);
    expect(d.tablolar[0]!.satirlar).toEqual([
      ["Devam oranı", "%82", "%", "", "", "gunluk.v1", "Aralık 2026"],
      ["Talep sayısı", "Veri yok", "adet", "", "", "gunluk.t1", "Aralık 2026"],
    ]);
    expect(d.notlar).toEqual([
      "Ay tamamlanmadı · Verinin tarihi: 17.12.2026 09:15",
      "Şu göstergeler için veri yok: Talep sayısı.",
    ]);
  });

  it("üst bilgi sunucudan: program, raporu alan, alınma anı", () => {
    const d = tamam(aylik);
    expect(d.ustBilgi).toContainEqual(["Program", "Program 2026 Güz"]);
    expect(d.ustBilgi).toContainEqual(["Raporu alan", "Örnek Direktör"]);
    expect(d.ustBilgi).toContainEqual([
      "Alınma tarihi ve saati",
      "17.12.2026 10:00",
    ]);
  });

  it("biten ayda 'Ay tamamlanmadı' yok", () => {
    expect(tamam({ ...aylik, ay: "2026-11" }).notlar).toEqual([
      "Şu göstergeler için veri yok: Talep sayısı.",
    ]);
  });

  it("verinin başladığı ilk ayda başlangıç notu (ekrandakiyle aynı metin)", () => {
    const s = { ...sunucu, veriBaslangici: "2026-11-20" };
    expect(tamam({ ...aylik, ay: "2026-11" }, s).notlar).toEqual([
      "Veri 20 Kasım'dan itibaren · Kapsanan tarih aralığı: 20–30 Kasım 2026",
      "Şu göstergeler için veri yok: Talep sayısı.",
    ]);
    // Süren ilk ay: devam notu, sonra başlangıç notu (bugüne kadar).
    expect(
      tamam(aylik, { ...sunucu, veriBaslangici: "2026-12-02" }).notlar,
    ).toEqual([
      "Ay tamamlanmadı · Verinin tarihi: 17.12.2026 09:15",
      "Veri 2 Aralık'tan itibaren · Kapsanan tarih aralığı: 2–17 Aralık 2026",
      "Şu göstergeler için veri yok: Talep sayısı.",
    ]);
    // Sonraki aylarda not yok.
    expect(tamam(aylik, s).notlar).not.toContainEqual(
      expect.stringContaining("itibaren"),
    );
  });

  it("gelecekteki ay geçersiz", () => {
    expect(raporDosyasiModeli({ ...aylik, ay: "2027-01" }, sunucu).durum).toBe(
      "gecersiz",
    );
  });
});

describe("sprint özeti modeli", () => {
  it("süren sprintte 'Sprint devam ediyor'; ekip sayıları metin", () => {
    const d = tamam(sprint);
    expect(d.notlar).toEqual([
      "Sprint devam ediyor · Verinin tarihi: 17.12.2026 09:15",
    ]);
    expect(d.tablolar.at(-1)!.satirlar).toEqual([["Ekip A", "10", "7", "3"]]);
  });

  it("biten sprintte not yok", () => {
    const biten = {
      ...sprint,
      sprint: { ad: "Sprint 3", baslangic: "2026-11-23", bitis: "2026-12-06" },
    } as RaporIstegi;
    expect(tamam(biten).notlar).toEqual([]);
  });

  it("başlamamış ya da ters tarihli sprint geçersiz", () => {
    for (const s of [
      { ad: "S", baslangic: "2026-12-21", bitis: "2027-01-03" },
      { ad: "S", baslangic: "2026-12-10", bitis: "2026-12-01" },
    ]) {
      expect(
        raporDosyasiModeli({ ...sprint, sprint: s } as RaporIstegi, sunucu)
          .durum,
      ).toBe("gecersiz");
    }
  });
});

describe("raporProgramAdi", () => {
  it("dönemin son günündeki program; bugünü geçmez; yoksa bilinmiyor", () => {
    expect(raporProgramAdi(programlar, "2026-05-31", "2026-12-17")).toBe(
      "Program 2026 Bahar",
    );
    expect(raporProgramAdi(programlar, "2026-12-31", "2026-12-17")).toBe(
      "Program 2026 Güz",
    );
    expect(raporProgramAdi([], "2026-12-31", "2026-12-17")).toBe(BILINMIYOR);
  });
});
