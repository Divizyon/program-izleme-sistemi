import { describe, expect, it } from "vitest";

import type { Etkinlik, EtkinlikKaydi } from "@/lib/devam";

import {
  etkinlikDetayiniKur,
  SONUC_ETIKETLERI,
  type DetayHamVeri,
  type DetayKatilimi,
} from "./etkinlikler";

// Sentetik veri: program 1–31 Aralık 2026, bugün 10 Aralık.
const A = "00000000-0000-4000-8000-00000000000a";
const BUGUN = "2026-12-10";

function ham(ek: Partial<DetayHamVeri> = {}): DetayHamVeri {
  return {
    programlar: [
      {
        id: 1,
        name: "İterasyon 1",
        starts_on: "2026-12-01",
        ends_on: "2026-12-31",
      },
      { id: 9, name: "Seed", starts_on: "2025-01-01", ends_on: "2025-01-31" },
    ],
    olaylar: [
      // UTC saatleri; 07:00Z = 10:00 İstanbul.
      {
        id: 3,
        iteration_id: 1,
        starts_at: "2026-12-03T07:00:00Z",
        title: "Atölye",
      },
      {
        id: 1,
        iteration_id: 1,
        starts_at: "2026-12-02T07:00:00Z",
        title: "Açılış",
      },
      {
        id: 2,
        iteration_id: 1,
        starts_at: "2026-12-02T11:00:00Z",
        title: "Mentor saati",
      },
      {
        id: 4,
        iteration_id: 1,
        starts_at: "2026-12-04T07:00:00Z",
        title: "Sunum",
      },
      {
        id: 5,
        iteration_id: 1,
        starts_at: "2026-12-05T07:00:00Z",
        title: "Kod okuma",
      },
      {
        id: 6,
        iteration_id: 1,
        starts_at: "2026-12-12T07:00:00Z",
        title: "Demo günü",
      },
      {
        id: 7,
        iteration_id: 9,
        starts_at: "2025-01-05T07:00:00Z",
        title: "Seed etkinliği",
      },
      {
        id: 8,
        iteration_id: null,
        starts_at: "2026-12-06T07:00:00Z",
        title: "Showcase",
      },
    ],
    uyelikler: [{ squad_id: 10, joined_on: "2026-12-01", left_on: null }],
    squadlar: [{ id: 10, name: "Ekip Mavi" }],
    kullanici: { name: "Deneme", surname: "Katılımcı", is_active: true },
    ...ek,
  };
}

const e = (id: string, gun: string, senkronBasarili = true): Etkinlik => ({
  id,
  gun,
  senkronBasarili,
});
const k = (
  etkinlikId: string,
  durum: EtkinlikKaydi["durum"],
  katilimciId: string | null = A,
): EtkinlikKaydi => ({ katilimciId, etkinlikId, durum });

const KATILIM: DetayKatilimi = {
  etkinlikler: [
    e("1", "2026-12-02"),
    e("2", "2026-12-02"),
    e("3", "2026-12-03"),
    e("4", "2026-12-04"),
    e("5", "2026-12-05", false),
    e("7", "2025-01-05"),
    e("8", "2026-12-06"),
  ],
  kayitlar: [
    k("1", "attended"),
    k("2", "online"),
    k("3", "excused"),
    k("4", "absent"),
    k("1", "absent", "00000000-0000-4000-8000-00000000000b"),
  ],
};

function kur(h = ham(), katilim = KATILIM) {
  const sonuc = etkinlikDetayiniKur(A, h, katilim, BUGUN);
  if (sonuc.durum !== "tamam") throw new Error(sonuc.durum);
  return sonuc.detay;
}

describe("etkinlikDetayiniKur", () => {
  it("etkinlikler tarih ve saat sırasında; aynı gündeki iki etkinlik ayrı satır", () => {
    expect(kur().satirlar.map((s) => [s.id, s.baslik])).toEqual([
      ["1", "Açılış"],
      ["2", "Mentor saati"],
      ["3", "Atölye"],
      ["4", "Sunum"],
      ["5", "Kod okuma"],
      ["6", "Demo günü"],
    ]);
  });

  it("her gerçekleşmiş etkinlik kendi durumuyla; Online ve Mazeretli dönüşmez", () => {
    const metinler = kur().satirlar.map((s) => s.etiket?.metin ?? null);
    expect(metinler).toEqual([
      "Katıldı",
      "Online",
      "Mazeretli",
      "Katılmadı",
      "Kayıt eksik",
      null,
    ]);
  });

  it("kaydı olmayan etkinlik T-20.0'a göre: senkron varsa Katılmadı, yoksa Kayıt eksik", () => {
    const detay = kur(ham(), {
      etkinlikler: [e("1", "2026-12-02", true), e("2", "2026-12-02", false)],
      kayitlar: [],
    });
    expect(detay.satirlar.slice(0, 2).map((s) => s.sonuc)).toEqual([
      "absent",
      "kayit_eksik",
    ]);
  });

  it("gelecek etkinlik etiketsiz görünür (Günlük'te olmasa da)", () => {
    const gelecek = kur().satirlar.find((s) => s.id === "6");
    expect(gelecek).toMatchObject({ sonuc: "gelecek", etiket: null });
  });

  it("programa ait olmayan (seed, iterasyonsuz) etkinlikler listede yok", () => {
    const kimlikler = kur().satirlar.map((s) => s.id);
    expect(kimlikler).not.toContain("7");
    expect(kimlikler).not.toContain("8");
  });

  it("Günlük'te katılımı olmayan geçmiş etkinlik listede yok (listeyle aynı küme)", () => {
    const detay = kur(ham(), {
      etkinlikler: [e("1", "2026-12-02")],
      kayitlar: [k("1", "attended")],
    });
    expect(detay.satirlar.map((s) => s.id)).toEqual(["1", "6"]);
  });

  it("programa başlamadan önceki etkinlikler listede yok", () => {
    const detay = kur(
      ham({
        uyelikler: [{ squad_id: 10, joined_on: "2026-12-03", left_on: null }],
      }),
    );
    expect(detay.satirlar.map((s) => s.id)).toEqual(["3", "4", "5", "6"]);
  });

  it("özet sayılar oran kuralıyla aynı (Kayıt eksik paydaya girmez)", () => {
    expect(kur()).toMatchObject({
      katildi: 2,
      katilmadi: 2,
      online: 1,
      mazeretli: 1,
      kayitEksik: 1,
      oranMetni: "%50,0",
    });
  });

  it("ad, ekip ve programa başlama günü; ekip değiştirene en erken başlangıç", () => {
    const detay = kur(
      ham({
        uyelikler: [
          { squad_id: 11, joined_on: "2026-12-01", left_on: "2026-12-04" },
          { squad_id: 10, joined_on: "2026-12-04", left_on: null },
        ],
        squadlar: [
          { id: 10, name: "Ekip Mavi" },
          { id: 11, name: "Ekip Yeşil" },
        ],
      }),
    );
    expect(detay).toMatchObject({
      ad: "Deneme Katılımcı",
      ekip: "Ekip Mavi",
      programaBaslangic: "2026-12-01",
      aktif: true,
      devreDisi: false,
    });
  });

  it("katılımcı yoksa ya da üyeliği yoksa bulunamadi", () => {
    expect(
      etkinlikDetayiniKur(A, ham({ kullanici: null }), KATILIM, BUGUN),
    ).toEqual({ durum: "bulunamadi" });
    expect(
      etkinlikDetayiniKur(A, ham({ uyelikler: [] }), KATILIM, BUGUN),
    ).toEqual({ durum: "bulunamadi" });
  });

  it("program yoksa (bugünden önce başlamış dönem yok) program_yok", () => {
    expect(etkinlikDetayiniKur(A, ham(), KATILIM, "2024-06-01")).toEqual({
      durum: "program_yok",
    });
  });

  it("etiketler metinden ve ikondan ayırt edilir", () => {
    const etiketler = Object.values(SONUC_ETIKETLERI);
    expect(new Set(etiketler.map((x) => x.metin)).size).toBe(etiketler.length);
    expect(new Set(etiketler.map((x) => x.ikon)).size).toBe(etiketler.length);
  });
});
