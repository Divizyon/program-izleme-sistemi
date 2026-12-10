import { describe, expect, it } from "vitest";

import { kapanisEkrani, MESAJLAR } from "./gorunum";

const KAPANIS = {
  sprint: { id: "1", baslangic: "2026-11-30", bitis: "2026-12-13" },
  kapanisZamani: "2026-12-13T21:05:00.000Z",
  gorevler: [
    {
      id: "a",
      ad: "Kart a",
      listeId: "L1",
      ekip: "program-izleme",
      durum: "tamamlanan",
      baslangicTarihi: null,
      bitisTarihi: null,
    },
  ],
};
const PLAN = {
  sprintId: 1,
  kayitZamani: "2026-11-30T06:00:00.000Z",
  epicler: [
    { id: "a", ad: "Kart a", ekip: "program-izleme", ilkTeslimTarihi: null },
  ],
};
const tamam = {
  durum: "tamam" as const,
  programVar: true,
  kapanmisSprintSayisi: 1,
};

describe("kapanisEkrani (boş durumlar)", () => {
  it("her eksik veri için kendi mesajı", () => {
    expect(kapanisEkrani({ durum: "hata" })).toMatchObject({
      metin: MESAJLAR.hata,
    });
    expect(kapanisEkrani({ ...tamam, programVar: false })).toMatchObject({
      metin: MESAJLAR.programYok,
    });
    expect(
      kapanisEkrani({ ...tamam, kapanmisSprintSayisi: 0, kapanis: null }),
    ).toMatchObject({ metin: MESAJLAR.kapanmisSprintYok });
    expect(
      kapanisEkrani({ ...tamam, kapanis: { durum: "tablo_yok" } }),
    ).toMatchObject({ metin: MESAJLAR.tabloYok });
    expect(
      kapanisEkrani({ ...tamam, kapanis: { durum: "tamam", kayit: null } }),
    ).toEqual({ tur: "mesaj", metin: "Kapanış verisi bulunmuyor" });
    expect(
      kapanisEkrani({ ...tamam, kapanis: { durum: "tamam", kayit: { x: 1 } } }),
    ).toMatchObject({ metin: MESAJLAR.kapanisOkunamadi });
  });

  it("plan kaydı yoksa kapanış sayıları var, karşılaştırma yok", () => {
    const sonuc = kapanisEkrani({
      ...tamam,
      kapanis: { durum: "tamam", kayit: KAPANIS },
      plan: { durum: "tamam", kayit: null },
    });
    expect(sonuc).toMatchObject({
      tur: "sonuc",
      bolumler: null,
      kapanis: { tamamlananSayisi: 1 },
    });
  });

  it("plan ve kapanış varsa dört grup", () => {
    const sonuc = kapanisEkrani({
      ...tamam,
      kapanis: { durum: "tamam", kayit: KAPANIS },
      plan: { durum: "tamam", kayit: PLAN },
      etiketler: new Map([["a", ["pi-e1"]]]),
      sonraki: null,
    });
    expect(sonuc.tur).toBe("sonuc");
    if (sonuc.tur !== "sonuc") return;
    expect(sonuc.bolumler?.map((b) => b.sayi)).toEqual([1, 0, 0, 0]);
  });
});
