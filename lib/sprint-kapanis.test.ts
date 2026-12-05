import { describe, expect, it } from "vitest";

import {
  KAPANIS_VERISI_YOK_METNI,
  kapanisGorunumu,
  kapanisKaydiAl,
  kapanisKaydiEkle,
  type KapanisEpigiGirdisi,
} from "./sprint-kapanis";

// Sprint 3, 11 Aralık 2026 Cuma 18:00'de (İstanbul) kapanıyor.
const KAPANIS = "2026-12-11T15:00:00Z";

function epic(
  id: string,
  durum: string,
  hedefTarih: string | null = "2026-12-11",
): KapanisEpigiGirdisi {
  return { id, ad: `Epic ${id}`, durum, hedefTarih };
}

describe("kapanisKaydiAl", () => {
  // Task'taki tamamlanma koşulu 1
  it("açık epic sonraki sprinte devredilince kapanış kaydında eski sprintte ve açık görünür", () => {
    // ClickUp'ta sprintin o anki hali: biri teslim, biri açık
    const sprint3: { id: string; epicler: KapanisEpigiGirdisi[] } = {
      id: "sprint-3",
      epicler: [epic("e-1", "Closed"), epic("e-2", "in progress")],
    };

    const kayit = kapanisKaydiAl({
      sprintId: sprint3.id,
      epicler: sprint3.epicler,
      kapanisZamani: KAPANIS,
    });

    // Kapanıştan sonra açık epic ClickUp'ta sprint 4'e devrediliyor,
    // hedef tarihi ileri alınıyor ve durumu değişiyor.
    const devredilen = sprint3.epicler.splice(1, 1)[0];
    devredilen.durum = "Open";
    devredilen.hedefTarih = "2026-12-18";

    const gorunum = kapanisGorunumu(kayit);
    expect(gorunum.durum).toBe("var");
    if (gorunum.durum !== "var") return;

    expect(gorunum.kayit.sprintId).toBe("sprint-3");
    expect(gorunum.kayit.epicler).toEqual([
      {
        id: "e-1",
        ad: "Epic e-1",
        durum: "Closed",
        hedefTarih: "2026-12-11",
        sonuc: "teslim",
      },
      {
        id: "e-2",
        ad: "Epic e-2",
        durum: "in progress",
        hedefTarih: "2026-12-11",
        sonuc: "acik",
      },
    ]);
    expect(gorunum.teslimSayisi).toBe(1);
    expect(gorunum.acikSayisi).toBe(1);
  });

  it("kapanış zamanını, kapsamı, durumları ve hedef tarihleri saklar", () => {
    const kayit = kapanisKaydiAl({
      sprintId: "sprint-3",
      epicler: [epic("e-1", "in review", null)],
      kapanisZamani: KAPANIS,
    });

    expect(kayit).toEqual({
      sprintId: "sprint-3",
      kapanisZamani: "2026-12-11T15:00:00.000Z",
      epicler: [
        {
          id: "e-1",
          ad: "Epic e-1",
          durum: "in review",
          hedefTarih: null,
          sonuc: "acik",
        },
      ],
    });
  });

  it("kayıt sonradan değiştirilemez", () => {
    const kayit = kapanisKaydiAl({
      sprintId: "sprint-3",
      epicler: [epic("e-1", "Open")],
      kapanisZamani: KAPANIS,
    });

    expect(Object.isFrozen(kayit)).toBe(true);
    expect(Object.isFrozen(kayit.epicler)).toBe(true);
    expect(Object.isFrozen(kayit.epicler[0])).toBe(true);
  });

  // Teslim / açık ayrımı ortak iş sayım kuralından gelir (T-53.0)
  it("yalnızca CLOSED epic teslim sayılır; büyük/küçük harf fark etmez", () => {
    const kayit = kapanisKaydiAl({
      sprintId: "sprint-3",
      epicler: [
        epic("e-1", "Closed"),
        epic("e-2", "closed"),
        epic("e-3", "completed"),
        epic("e-4", "blocked"),
      ],
      kapanisZamani: KAPANIS,
    });

    expect(kayit.epicler.map((e) => e.sonuc)).toEqual([
      "teslim",
      "teslim",
      "acik",
      "acik",
    ]);
  });

  it("aynı epic iki kez gelirse son halini, silineni almaz", () => {
    const kayit = kapanisKaydiAl({
      sprintId: "sprint-3",
      epicler: [
        epic("e-1", "Open"),
        epic("e-1", "Closed"),
        { ...epic("e-2", "Open"), silindi: true },
      ],
      kapanisZamani: KAPANIS,
    });

    expect(kayit.epicler).toHaveLength(1);
    expect(kayit.epicler[0]).toMatchObject({ id: "e-1", sonuc: "teslim" });
  });

  it("sprintte epic yoksa boş kapsamla kaydı alır", () => {
    const kayit = kapanisKaydiAl({
      sprintId: "sprint-3",
      epicler: [],
      kapanisZamani: KAPANIS,
    });

    expect(kayit.epicler).toEqual([]);
    expect(kapanisGorunumu(kayit)).toMatchObject({
      durum: "var",
      teslimSayisi: 0,
      acikSayisi: 0,
    });
  });

  it("sprint kimliği ya da kapanış zamanı geçersizse kayıt almaz", () => {
    expect(() =>
      kapanisKaydiAl({ sprintId: " ", epicler: [], kapanisZamani: KAPANIS }),
    ).toThrow();
    expect(() =>
      kapanisKaydiAl({
        sprintId: "sprint-3",
        epicler: [],
        kapanisZamani: "dün",
      }),
    ).toThrow(RangeError);
  });

  it("adı ya da durumu eksik epic'le kayıt almaz", () => {
    expect(() =>
      kapanisKaydiAl({
        sprintId: "sprint-3",
        epicler: [{ id: "e-1", ad: "", durum: "Open", hedefTarih: null }],
        kapanisZamani: KAPANIS,
      }),
    ).toThrow();
  });
});

describe("kapanisKaydiEkle", () => {
  const kayit = kapanisKaydiAl({
    sprintId: "sprint-3",
    epicler: [epic("e-1", "Open")],
    kapanisZamani: KAPANIS,
  });

  it("sprintin ilk kaydını ekler", () => {
    expect(kapanisKaydiEkle([], kayit)).toEqual([kayit]);
  });

  it("aynı sprint için ikinci kaydı reddeder", () => {
    const sonraki = kapanisKaydiAl({
      sprintId: "sprint-3",
      epicler: [epic("e-1", "Closed")],
      kapanisZamani: "2026-12-12T09:00:00Z",
    });

    expect(() => kapanisKaydiEkle([kayit], sonraki)).toThrow(/kayıt zaten var/);
  });
});

describe("kapanisGorunumu", () => {
  // Task'taki tamamlanma koşulu 2
  it("kayıt yoksa 'Kapanış verisi bulunmuyor' yazar", () => {
    expect(kapanisGorunumu(null)).toEqual({
      durum: "veri_yok",
      metin: "Kapanış verisi bulunmuyor",
    });
    expect(kapanisGorunumu(undefined)).toEqual({
      durum: "veri_yok",
      metin: KAPANIS_VERISI_YOK_METNI,
    });
  });

  it("veritabanından gelen kaydı doğrular", () => {
    const saklanan = {
      sprintId: "sprint-3",
      kapanisZamani: "2026-12-11T15:00:00+00:00",
      epicler: [
        {
          id: "e-1",
          ad: "Epic e-1",
          durum: "Open",
          hedefTarih: "2026-12-11",
          sonuc: "acik",
        },
      ],
    };

    expect(kapanisGorunumu(saklanan)).toMatchObject({
      durum: "var",
      acikSayisi: 1,
    });
  });

  it("bozuk ya da beklenmeyen alanlı kaydı göstermez", () => {
    expect(() => kapanisGorunumu({ sprintId: "sprint-3" })).toThrow();
    expect(() =>
      kapanisGorunumu({
        sprintId: "sprint-3",
        kapanisZamani: KAPANIS,
        epicler: [],
        fazla: true,
      }),
    ).toThrow();
  });
});
