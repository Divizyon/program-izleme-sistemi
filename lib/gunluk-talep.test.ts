import { describe, expect, it } from "vitest";

import type { IterasyonSatiri } from "@/lib/gunluk-aktiflik";
import {
  gunlukTalepleriniOku,
  TALEP_OKUMA_HATASI_MESAJI,
  type TalepOkumaBagimliliklari,
} from "@/lib/gunluk-talep";

// Bugün 12 Aralık 2026. Program: 10 ve 11 numaralı bitişik dönemler
// (20 Ekim – 18 Aralık). 1 numaralı seed dönemi zincire bitişik değil.
const SIMDI = new Date("2026-12-12T09:00:00Z");

const DONEMLER: IterasyonSatiri[] = [
  { id: 1, name: "seed", starts_on: "2026-01-01", ends_on: "2026-01-31" },
  { id: 10, name: "Dönem 1", starts_on: "2026-10-20", ends_on: "2026-11-18" },
  { id: 11, name: "Dönem 2", starts_on: "2026-11-19", ends_on: "2026-12-18" },
];

const SATIRLAR = [
  // Programda; görünüme fazladan alan gelse bile taşınmamalı.
  {
    request_id: "t-1",
    opened_at: "2026-11-20T10:00:00Z",
    iteration_id: 11,
    request_text: "talep metni",
    owner_id: "kisi-1",
    messages: ["mesaj"],
  },
  // Programda; sayı kimlik metne çevrilir.
  { request_id: 2, opened_at: "2026-10-25T08:00:00Z", iteration_id: 10 },
  // Seed dönemi: programda değil.
  { request_id: "t-eski", opened_at: "2026-01-10T10:00:00Z", iteration_id: 1 },
  // Program başlamadan açılmış: alınmaz.
  { request_id: "t-erken", opened_at: "2026-10-19T10:00:00Z", iteration_id: 10 },
  // Talep kimliği eksik: hata raporuna girer.
  { request_id: null, opened_at: "2026-11-21T10:00:00Z", iteration_id: 11 },
];

function bagimliliklar(
  degisiklik: Partial<TalepOkumaBagimliliklari> = {},
): TalepOkumaBagimliliklari {
  return {
    izinVar: async () => true,
    oku: async () => SATIRLAR,
    iterasyonlar: async () => DONEMLER,
    simdi: () => SIMDI,
    ...degisiklik,
  };
}

describe("gunlukTalepleriniOku", () => {
  it("programdaki talepleri yalnızca üç alanla, eskiden yeniye döner", async () => {
    const sonuc = await gunlukTalepleriniOku(bagimliliklar());
    expect(sonuc.durum).toBe("tamam");
    if (sonuc.durum !== "tamam") return;

    // toEqual: talep metni, sahip ve mesajlar sonuçta olmamalı.
    expect(sonuc.talepler).toEqual([
      { talepId: "2", acilmaZamani: "2026-10-25T08:00:00Z", donemId: 10 },
      { talepId: "t-1", acilmaZamani: "2026-11-20T10:00:00Z", donemId: 11 },
    ]);
    expect(sonuc.programBaslangici).toBe("2026-10-20");
    expect(sonuc.bugun).toBe("2026-12-12");
  });

  it("hatalı satırı rapora koyar, diğerlerini okumaya devam eder", async () => {
    const sonuc = await gunlukTalepleriniOku(bagimliliklar());
    if (sonuc.durum !== "tamam") throw new Error("tamam bekleniyordu");
    expect(sonuc.hatalar.map((h) => h.sira)).toEqual([5]);
    expect(sonuc.talepler).toHaveLength(2);
  });

  it("program yoksa talep dönmez", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({ iterasyonlar: async () => [] }),
    );
    if (sonuc.durum !== "tamam") throw new Error("tamam bekleniyordu");
    expect(sonuc.talepler).toEqual([]);
    expect(sonuc.programBaslangici).toBeNull();
  });

  it("görünüm ya da talep alanları yoksa gorunum_yok döner", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({ oku: async () => null }),
    );
    expect(sonuc).toEqual({ durum: "gorunum_yok" });
  });

  it("izin yoksa görünüme hiç gitmez", async () => {
    let okundu = false;
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        izinVar: async () => false,
        oku: async () => {
          okundu = true;
          return SATIRLAR;
        },
      }),
    );
    expect(sonuc).toEqual({ durum: "yetkisiz" });
    expect(okundu).toBe(false);
  });

  it("okuma başarısız olunca hata mesajı döner", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        oku: async () => {
          throw new Error("bağlantı koptu");
        },
      }),
    );
    expect(sonuc).toEqual({ durum: "hata", mesaj: TALEP_OKUMA_HATASI_MESAJI });
  });

  it("dönemler okunamazsa hata mesajı döner", async () => {
    const sonuc = await gunlukTalepleriniOku(
      bagimliliklar({
        iterasyonlar: async () => {
          throw new Error("RLS");
        },
      }),
    );
    expect(sonuc).toEqual({ durum: "hata", mesaj: TALEP_OKUMA_HATASI_MESAJI });
  });
});