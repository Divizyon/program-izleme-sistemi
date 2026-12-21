import { describe, expect, it } from "vitest";

import {
  AYLIK_SUTUNLAR,
  BILINMIYOR,
  EKIP_SUTUNLARI,
  aylikRaporDosyasi,
  dosyaAdiParcasi,
  raporDosyaAdi,
  sprintOzetiDosyasi,
  tamDosyaAdi,
} from "./rapor-dosyasi";

const tr = (s: string) => new Date(`${s}+03:00`);

const ortak = {
  programAdi: "Yazılım Gelişim Programı 2026",
  alinmaAni: tr("2026-12-16T21:05:00"),
  veriGuncellenme: tr("2026-12-16T20:15:00"),
  direktorAdi: "Örnek Direktör",
};

const ayDonemi = { tur: "ay", ay: "2026-12", ad: "Aralık 2026" } as const;
const sprintDonemi = {
  tur: "sprint",
  ad: "Sprint 4",
  baslangic: "2026-12-07",
  bitis: "2026-12-20",
} as const;

const aylik = () =>
  aylikRaporDosyasi({
    ustBilgi: { ...ortak, donem: ayDonemi },
    gostergeler: [
      {
        ad: "Devam oranı",
        deger: "%82",
        birim: "%",
        kaynak: "gunluk.pizle_gunluk_katilim_v1",
        aciklama: "",
        degisim: "",
      },
      {
        ad: "Talep sayısı",
        deger: "Veri yok",
        birim: "adet",
        kaynak: "gunluk.pizle_gunluk_talep_v1",
        aciklama: "Sprint 4",
        degisim: "+6 puan",
      },
    ],
    notlar: [
      "Ay tamamlanmadı · Verinin tarihi: 16.12.2026 20:15",
      "Şu göstergeler için veri yok: Talep sayısı.",
    ],
  });

describe("üst bilgi", () => {
  it("program, tür, ay, alınma anı, verinin güncellenmesi ve raporu alan (TR saati)", () => {
    expect(aylik().ustBilgi).toEqual([
      ["Program", "Yazılım Gelişim Programı 2026"],
      ["Rapor türü", "Aylık gösterge raporu"],
      ["Ay", "Aralık 2026"],
      ["Alınma tarihi ve saati", "16.12.2026 21:05"],
      ["Verinin son güncellenme zamanı", "16.12.2026 20:15"],
      ["Raporu alan", "Örnek Direktör"],
    ]);
  });

  it("sprintte sprint adı ve tarih aralığı; güncellenme bilinmiyorsa söylenir", () => {
    const d = sprintOzetiDosyasi({
      ustBilgi: { ...ortak, veriGuncellenme: null, donem: sprintDonemi },
      bolumler: [],
      ekipler: [],
      notlar: [],
    });
    expect(d.ustBilgi[2]).toEqual([
      "Sprint",
      "Sprint 4 (07.12.2026 – 20.12.2026)",
    ]);
    expect(d.ustBilgi[4]).toEqual([
      "Verinin son güncellenme zamanı",
      BILINMIYOR,
    ]);
  });
});

describe("aylık dosya", () => {
  it("yalnız seçilen göstergeler; her birinde ad, değer, birim, açıklama, değişim, kaynak, ay", () => {
    const d = aylik();
    expect(d.tablolar).toHaveLength(1);
    expect(d.tablolar[0]?.sutunlar).toEqual(AYLIK_SUTUNLAR);
    expect(d.tablolar[0]?.satirlar).toEqual([
      [
        "Devam oranı",
        "%82",
        "%",
        "",
        "",
        "gunluk.pizle_gunluk_katilim_v1",
        "Aralık 2026",
      ],
      [
        "Talep sayısı",
        "Veri yok",
        "adet",
        "Sprint 4",
        "+6 puan",
        "gunluk.pizle_gunluk_talep_v1",
        "Aralık 2026",
      ],
    ]);
  });

  it("notlar raporun başında, verildiği sırayla", () => {
    expect(aylik().notlar).toEqual([
      "Ay tamamlanmadı · Verinin tarihi: 16.12.2026 20:15",
      "Şu göstergeler için veri yok: Talep sayısı.",
    ]);
  });

  it("gösterge seçilmeden dosya kurulmaz", () => {
    expect(() =>
      aylikRaporDosyasi({
        ustBilgi: { ...ortak, donem: ayDonemi },
        gostergeler: [],
        notlar: [],
      }),
    ).toThrow();
  });
});

describe("sprint dosyası", () => {
  it("özetin bütün bölümleri, sonra her ekip ayrı satırda", () => {
    const d = sprintOzetiDosyasi({
      ustBilgi: { ...ortak, donem: sprintDonemi },
      bolumler: [
        {
          baslik: "Genel",
          satirlar: [
            ["Planlanan iş", "40"],
            ["Tamamlanan iş", "25"],
            ["Bekleyen iş", "15"],
          ],
        },
        { baslik: "Ek göstergeler", satirlar: [["Gecikmiş kart", "3"]] },
      ],
      ekipler: [
        { ekip: "Ekip A", planlanan: "20", tamamlanan: "12", bekleyen: "8" },
        { ekip: "Ekip B", planlanan: "20", tamamlanan: "13", bekleyen: "7" },
      ],
      notlar: ["Sprint devam ediyor · Verinin tarihi: 16.12.2026 20:15"],
    });
    expect(d.baslik).toBe("Sprint özeti · Sprint 4");
    expect(d.tablolar.map((t) => t.baslik)).toEqual([
      "Genel",
      "Ek göstergeler",
      "Ekip kırılımı",
    ]);
    expect(d.tablolar[2]?.sutunlar).toEqual(EKIP_SUTUNLARI);
    expect(d.tablolar[2]?.satirlar).toEqual([
      ["Ekip A", "20", "12", "8"],
      ["Ekip B", "20", "13", "7"],
    ]);
    expect(d.notlar).toEqual([
      "Sprint devam ediyor · Verinin tarihi: 16.12.2026 20:15",
    ]);
  });
});

describe("dosya adı", () => {
  it("rapor türü ve ay ya da sprint adı", () => {
    expect(raporDosyaAdi("aylik", ayDonemi)).toBe(
      "aylik-gosterge-raporu-2026-12",
    );
    expect(raporDosyaAdi("sprint", sprintDonemi)).toBe("sprint-ozeti-sprint-4");
    expect(tamDosyaAdi(aylik(), "xlsx")).toBe(
      "aylik-gosterge-raporu-2026-12.xlsx",
    );
    expect(tamDosyaAdi(aylik(), "pdf")).toBe(
      "aylik-gosterge-raporu-2026-12.pdf",
    );
  });

  it("Türkçe harfler ve işaretler sadeleşir", () => {
    expect(dosyaAdiParcasi("İŞ Çıkışı / Güz ÖĞÜ")).toBe("is-cikisi-guz-ogu");
    expect(raporDosyaAdi("sprint", { ...sprintDonemi, ad: "///" })).toBe(
      "sprint-ozeti-rapor",
    );
  });
});

describe("kişi adı yok", () => {
  it("raporu alan Direktör dışında kişi alanı yok", () => {
    const d = aylik();
    const hucreler = [
      ...d.ustBilgi.flat(),
      ...d.notlar,
      ...d.tablolar.flatMap((t) => [
        t.baslik,
        ...t.sutunlar,
        ...t.satirlar.flat(),
      ]),
    ];
    expect(hucreler.filter((h) => h === "Örnek Direktör")).toHaveLength(1);
  });
});
