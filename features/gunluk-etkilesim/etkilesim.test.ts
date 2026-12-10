import { describe, expect, it, vi } from "vitest";

import {
  gunlukAktifliginiOku,
  programGunleriniSec,
  type AktiflikOkumaBagimliliklari,
} from "@/lib/gunluk-aktiflik";

import { etkilesimSayilari } from "./etkilesim";

const ALI = "11111111-1111-4111-8111-111111111111";
const AYSE = "22222222-2222-4222-8222-222222222222";
const CAN = "33333333-3333-4333-8333-333333333333";

// Okuma anı: 9 Aralık 2026 12:00 Türkiye saati. Program günleri 7–10 Aralık;
// 10 Aralık henüz gelmedi.
const SIMDI = new Date("2026-12-09T09:00:00.000Z");
const TAKVIM = new Set([
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
]);

function satir(user_id: string, entry_day: string, saat = "10:00") {
  return { user_id, entry_day, created_at: `${entry_day}T${saat}:00+00:00` };
}

function okuma(
  satirlar: () => readonly unknown[],
): AktiflikOkumaBagimliliklari {
  return {
    izinVar: vi.fn(async () => true),
    kisiGorebilir: vi.fn(async () => false),
    oku: vi.fn(async () => satirlar()),
    programGunleri: vi.fn(async () => TAKVIM),
    ortakKatilimcilar: vi.fn(async () => new Set([ALI, AYSE, CAN])),
    eslesmeyenleriYaz: vi.fn(async () => {}),
    acikEslesmeyenler: vi.fn(async (): Promise<readonly string[]> => []),
    eslesenleriIsaretle: vi.fn(async () => {}),
    logYaz: vi.fn(async () => {}),
    simdi: () => SIMDI,
  };
}

/** T-2.2'nin okumasını çalıştırır, sonucu etkileşim sayısına çevirir. */
async function oku(b: AktiflikOkumaBagimliliklari) {
  const sonuc = await gunlukAktifliginiOku(b);
  if (sonuc.durum !== "tamam") throw new Error(sonuc.durum);
  return etkilesimSayilari(sonuc.gunler, sonuc.programGunleri, sonuc.bugun);
}

describe("etkilesimSayilari", () => {
  it("her gerçekleşmiş program gününü sırayla verir; kaydı olmayan gün 0", () => {
    expect(
      etkilesimSayilari(
        [{ gun: "2026-12-08", aktifKisiSayisi: 2 }],
        ["2026-12-09", "2026-12-07", "2026-12-08", "2026-12-10"],
        "2026-12-09",
      ),
    ).toEqual([
      { gun: "2026-12-07", kisiSayisi: 0 },
      { gun: "2026-12-08", kisiSayisi: 2 },
      { gun: "2026-12-09", kisiSayisi: 0 },
    ]);
  });

  it("takvim boşsa liste boş", () => {
    expect(etkilesimSayilari([], [], "2026-12-09")).toEqual([]);
  });
});

describe("Günlük okumasından etkileşim sayısı", () => {
  it("aynı kişinin aynı gündeki iki kaydı bir sayılıyor", async () => {
    const b = okuma(() => [
      satir(ALI, "2026-12-08", "09:00"),
      satir(ALI, "2026-12-08", "17:00"),
      satir(AYSE, "2026-12-08"),
    ]);
    expect(await oku(b)).toContainEqual({ gun: "2026-12-08", kisiSayisi: 2 });
  });

  it("yalnızca kişinin kendisine açık (gizli) kayıt da sayılıyor", async () => {
    // Görünümde görünürlük ve içerik alanı yok; gizli kayıt da bir satırdır.
    // Satırda başka alan gelse bile sayıyı değiştirmez.
    const b = okuma(() => [
      { ...satir(ALI, "2026-12-09"), visibility: "private", content: "gizli" },
    ]);
    expect(await oku(b)).toContainEqual({ gun: "2026-12-09", kisiSayisi: 1 });
  });

  it("gelecek tarihli kayıt sayıya girmiyor; gelmemiş program günü listede yok", async () => {
    const b = okuma(() => [
      satir(ALI, "2026-12-09"),
      satir(AYSE, "2026-12-10"),
    ]);
    expect(await oku(b)).toEqual([
      { gun: "2026-12-07", kisiSayisi: 0 },
      { gun: "2026-12-08", kisiSayisi: 0 },
      { gun: "2026-12-09", kisiSayisi: 1 },
    ]);
  });

  it("silinen kayıt sonraki okumada sayıdan düşüyor", async () => {
    let satirlar = [satir(ALI, "2026-12-08"), satir(AYSE, "2026-12-08")];
    const b = okuma(() => satirlar);
    expect(await oku(b)).toContainEqual({ gun: "2026-12-08", kisiSayisi: 2 });

    satirlar = [satir(ALI, "2026-12-08")]; // Ayşe'nin kaydı Günlük'te silindi
    expect(await oku(b)).toContainEqual({ gun: "2026-12-08", kisiSayisi: 1 });
  });

  it("sayı saklanmıyor: her okuma görünümü yeniden okuyup hesaplıyor", async () => {
    const b = okuma(() => [satir(CAN, "2026-12-07")]);
    await oku(b);
    await oku(b);
    expect(b.oku).toHaveBeenCalledTimes(2);
  });

  it("seed iterasyonundaki gün program günü değil; listede yok, kaydı sayılmaz", async () => {
    // Gerçek program 19 Kasım–18 Aralık; seed iterasyonu 7 Aralık'ta tek
    // etkinlikle, gerçek takvime bitişik değil.
    const iterasyonlar = [
      { id: 1, starts_on: "2026-11-19", ends_on: "2026-12-18" },
      { id: 9, starts_on: "2026-12-07", ends_on: "2026-12-07" },
    ];
    const etkinlikler = [
      { id: 1, iteration_id: 1, starts_at: "2026-12-08T15:00:00+00:00" },
      { id: 2, iteration_id: 9, starts_at: "2026-12-07T15:00:00+00:00" },
    ];
    const b = {
      ...okuma(() => [satir(ALI, "2026-12-07"), satir(AYSE, "2026-12-08")]),
      programGunleri: vi.fn(async (bugun: string) =>
        programGunleriniSec(iterasyonlar, etkinlikler, bugun),
      ),
    };
    expect(await oku(b)).toEqual([{ gun: "2026-12-08", kisiSayisi: 1 }]);
  });

  it("kişi verisini göremeyen rolde de gün bazındaki sayı gelir", async () => {
    const b = okuma(() => [
      satir(ALI, "2026-12-07"),
      satir(AYSE, "2026-12-07"),
    ]);
    const sonuc = await gunlukAktifliginiOku(b);
    expect(sonuc).toMatchObject({ durum: "tamam", kisiler: [] });
    expect(await oku(b)).toContainEqual({ gun: "2026-12-07", kisiSayisi: 2 });
  });
});
