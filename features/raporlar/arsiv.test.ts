import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { aylikRaporDosyasi, sprintOzetiDosyasi } from "@/lib/rapor-dosyasi";
import { excelDosyasiUret, excelHucreleriniOku } from "@/lib/rapor-excel";

import {
  ARSIV_METINLERI,
  arsivAdresi,
  arsivDosyaAdi,
  arsivFiltresiOku,
  arsivIcerigi,
  arsivListesi,
  arsivSatiri,
  halidirMetni,
  type ArsivAdlari,
  type ArsivSatiri,
} from "./arsiv";
import { arsivIndirmeIstegi } from "./arsiv-indirme";

const ID1 = "11111111-1111-4111-8111-111111111111";
const ID2 = "22222222-2222-4222-8222-222222222222";
const ID3 = "33333333-3333-4333-8333-333333333333";

const ham = (ek: Record<string, unknown>) => ({
  id: ID1,
  report_type: "monthly",
  month: "2026-11-01",
  sprint_id: null,
  taken_by: "u-1",
  taken_at: "2026-12-17T11:30:00Z",
  xlsx_path: `aylik/2026-11/${ID1}.xlsx`,
  pdf_path: `aylik/2026-11/${ID1}.pdf`,
  ...ek,
});

const satirlar: ArsivSatiri[] = [
  arsivSatiri(ham({}))!,
  arsivSatiri(
    ham({
      id: ID2,
      report_type: "sprint",
      month: null,
      sprint_id: 4,
      taken_at: "2026-12-17T12:00:00Z",
      xlsx_path: `sprint/4/${ID2}.xlsx`,
      pdf_path: `sprint/4/${ID2}.pdf`,
    }),
  )!,
  // Aynı gün aynı rapor ikinci kez: ayrı satır (E9-T06 · AC-4).
  arsivSatiri(ham({ id: ID3, taken_at: "2026-12-17T08:00:00Z" }))!,
];

const adlar: ArsivAdlari = {
  sprintAdlari: new Map([[4, "Sprint 4"]]),
  kisiAdlari: new Map([["u-1", "Örnek Direktör"]]),
};

describe("arsivSatiri", () => {
  it("tablonun satırını ekran satırına çevirir", () => {
    expect(satirlar[0]).toEqual({
      id: ID1,
      tur: "aylik",
      ay: "2026-11",
      sprintId: null,
      alanKisi: "u-1",
      alinmaAni: "2026-12-17T11:30:00Z",
      xlsxYolu: `aylik/2026-11/${ID1}.xlsx`,
      pdfYolu: `aylik/2026-11/${ID1}.pdf`,
    });
  });
  it("biçimi tutmayan satır ekrana girmez", () => {
    expect(arsivSatiri(ham({ month: null }))).toBeNull();
    expect(arsivSatiri(ham({ report_type: "haftalik" }))).toBeNull();
    expect(arsivSatiri(ham({ id: "x" }))).toBeNull();
  });
});

describe("arsivListesi (US-9.3.2)", () => {
  const hepsi = { tur: null, donem: null };

  it("tür, dönem, alınma tarihi ve saati, alan; en son alınan üstte (AC-1)", () => {
    const l = arsivListesi(satirlar, hepsi, adlar);
    expect(l.satirlar.map((s) => s.id)).toEqual([ID2, ID1, ID3]);
    expect(l.satirlar[0]).toEqual({
      id: ID2,
      turAdi: "Sprint özeti",
      donemAdi: "Sprint 4",
      alinma: "17.12.2026 15:00",
      alanAdi: "Örnek Direktör",
    });
    expect(l.satirlar[1].donemAdi).toBe("Kasım 2026");
    expect(l.bosMetin).toBeNull();
  });

  it("türe ve döneme göre daralır (AC-2)", () => {
    expect(
      arsivListesi(satirlar, { tur: "sprint", donem: null }, adlar).satirlar,
    ).toHaveLength(1);
    const ay = arsivListesi(
      satirlar,
      { tur: null, donem: "ay:2026-11" },
      adlar,
    );
    expect(ay.satirlar.map((s) => s.id)).toEqual([ID1, ID3]);
  });

  it("dönem seçenekleri arşivde geçen dönemler; tür seçiliyse o türün", () => {
    expect(arsivListesi(satirlar, hepsi, adlar).donemSecenekleri).toEqual([
      { deger: "sprint:4", etiket: "Sprint 4 · Sprint özeti" },
      { deger: "ay:2026-11", etiket: "Kasım 2026 · Aylık gösterge raporu" },
    ]);
    expect(
      arsivListesi(satirlar, { tur: "aylik", donem: null }, adlar)
        .donemSecenekleri,
    ).toHaveLength(1);
  });

  it("arşiv boşsa 'Henüz rapor alınmadı' (AC-3); filtre eşleşmezse ayrı metin", () => {
    expect(arsivListesi([], hepsi, adlar).bosMetin).toBe(
      "Henüz rapor alınmadı",
    );
    expect(
      arsivListesi(satirlar, { tur: null, donem: "ay:2025-01" }, adlar)
        .bosMetin,
    ).toBe(ARSIV_METINLERI.eslesmeYok);
  });

  it("adı okunamayan sprint ya da kişi —", () => {
    const l = arsivListesi(satirlar, hepsi, {
      sprintAdlari: new Map(),
      kisiAdlari: new Map(),
    });
    expect(l.satirlar[0].donemAdi).toBe("—");
    expect(l.satirlar[0].alanAdi).toBe("—");
  });
});

describe("filtre ve adres", () => {
  it("geçersiz değer yok sayılır", () => {
    expect(arsivFiltresiOku({ tur: "x", donem: "ay:26" })).toEqual({
      tur: null,
      donem: null,
    });
    expect(arsivFiltresiOku({ tur: "aylik", donem: "sprint:4" })).toEqual({
      tur: "aylik",
      donem: "sprint:4",
    });
  });
  it("adres ay, sprint ve filtreyi korur", () => {
    expect(
      arsivAdresi({
        ay: "2026-12",
        sprint: "4",
        filtre: { tur: "aylik", donem: null },
        kayit: ID1,
      }),
    ).toBe(
      `/raporlar?ay=2026-12&sprint=4&arsiv_tur=aylik&arsiv=${ID1}#rapor-bolum-arsiv`,
    );
  });
});

describe("açılan rapor (US-9.3.3)", () => {
  it("üstündeki not: 'Bu rapor <tarih ve saat> tarihindeki halidir' (AC-2)", () => {
    expect(halidirMetni("2026-12-17T11:30:00Z")).toBe(
      "Bu rapor 17.12.2026 14:30 tarihindeki halidir",
    );
  });

  it("saklanan Excel'den o günkü hali: aylık rapor (AC-1)", async () => {
    const dosya = aylikRaporDosyasi({
      ustBilgi: {
        programAdi: "Program 2026",
        alinmaAni: new Date("2026-12-17T11:30:00Z"),
        veriGuncellenme: null,
        direktorAdi: "Örnek Direktör",
        donem: { tur: "ay", ay: "2026-11", ad: "Kasım 2026" },
      },
      gostergeler: [
        {
          ad: "Devam oranı",
          deger: "%82",
          birim: "%",
          kaynak: "gunluk",
          aciklama: "",
          degisim: "",
        },
      ],
      notlar: ["Şu göstergeler için veri yok: Talep sayısı."],
    });
    const icerik = arsivIcerigi(
      await excelHucreleriniOku(await excelDosyasiUret(dosya)),
    );
    expect(icerik.baslik).toBe(dosya.baslik);
    expect(icerik.ustBilgi).toEqual(dosya.ustBilgi);
    expect(icerik.notlar).toEqual(dosya.notlar);
    expect(icerik.tablolar).toEqual(dosya.tablolar);
  });

  it("saklanan Excel'den o günkü hali: sprint özeti, bölümler ve ekip kırılımı", async () => {
    const dosya = sprintOzetiDosyasi({
      ustBilgi: {
        programAdi: "Program 2026",
        alinmaAni: new Date("2026-12-17T12:00:00Z"),
        veriGuncellenme: new Date("2026-12-17T10:00:00Z"),
        direktorAdi: "Örnek Direktör",
        donem: {
          tur: "sprint",
          ad: "Sprint 4",
          baslangic: "2026-12-07",
          bitis: "2026-12-20",
        },
      },
      bolumler: [{ baslik: "İşler", satirlar: [["Planlanan iş", "42"]] }],
      ekipler: [
        { ekip: "Ekip A", planlanan: "10", tamamlanan: "7", bekleyen: "3" },
      ],
      notlar: [],
    });
    const icerik = arsivIcerigi(
      await excelHucreleriniOku(await excelDosyasiUret(dosya)),
    );
    expect(icerik.ustBilgi).toEqual(dosya.ustBilgi);
    expect(icerik.notlar).toEqual([]);
    expect(icerik.tablolar).toEqual(dosya.tablolar);
  });
});

describe("yeniden indirme (US-9.3.3 · AC-3, AC-4)", () => {
  const baytlar = new Uint8Array([1, 2, 3]);
  const oku = vi.fn(async () => ({
    durum: "tamam" as const,
    satir: satirlar[0],
    baytlar,
    adlar,
  }));
  const direktor = { kullaniciId: "u-1", rol: "direktor" as const };

  it("saklanan dosya değiştirilmeden döner; adı tür, dönem ve alınma anı", async () => {
    const s = await arsivIndirmeIstegi({
      oturum: direktor,
      id: ID1,
      bicim: "pdf",
      oku,
    });
    expect(s).toEqual({
      durum: 200,
      baytlar,
      mimeTuru: "application/pdf",
      dosyaAdi: "aylik-gosterge-raporu-2026-11-alinma-2026-12-17-1430.pdf",
    });
    expect(oku).toHaveBeenCalledWith(ID1, "pdf");
  });

  it("rol yoksa okumaz", async () => {
    oku.mockClear();
    const s = await arsivIndirmeIstegi({
      oturum: { kullaniciId: "u-2", rol: null },
      id: ID1,
      bicim: "xlsx",
      oku,
    });
    expect(s.durum).toBe(403);
    expect(oku).not.toHaveBeenCalled();
    expect(
      (await arsivIndirmeIstegi({ oturum: null, id: ID1, bicim: "xlsx", oku }))
        .durum,
    ).toBe(401);
  });

  it("geçersiz kimlik ya da biçim 404; okunamazsa 500", async () => {
    expect(
      (
        await arsivIndirmeIstegi({
          oturum: direktor,
          id: "x",
          bicim: "pdf",
          oku,
        })
      ).durum,
    ).toBe(404);
    expect(
      (
        await arsivIndirmeIstegi({
          oturum: direktor,
          id: ID1,
          bicim: "csv",
          oku,
        })
      ).durum,
    ).toBe(404);
    const hata = await arsivIndirmeIstegi({
      oturum: direktor,
      id: ID1,
      bicim: "pdf",
      oku: async () => ({ durum: "hata" }),
    });
    expect(hata).toEqual({ durum: 500, mesaj: ARSIV_METINLERI.acilamadi });
  });

  it("sprint özeti dosya adı sprint adından", () => {
    expect(arsivDosyaAdi(satirlar[1], "Sprint 4", "xlsx")).toBe(
      "sprint-ozeti-sprint-4-alinma-2026-12-17-1500.xlsx",
    );
  });
});
