import { describe, expect, it } from "vitest";

import { planKaydiAl } from "./sprint-baslangic-plani";
import {
  DOGRULANAMADI_METNI,
  hedefGunuStatusu,
  teslimEtiketi,
  teslimEtiketiMetni,
  teslimListesi,
  type EpicGuncelDurumu,
  type StatuKaydi,
} from "./teslim-etiketi";

// Türkiye saatiyle 10 Aralık 2026, 12:00.
const SIMDI = "2026-12-10T09:00:00.000Z";

const kapali: EpicGuncelDurumu = {
  durum: "CLOSED",
  kapanisZamani: "2026-12-05T10:00:00.000Z",
};
const acik: EpicGuncelDurumu = { durum: "in progress", kapanisZamani: null };

describe("teslimEtiketi", () => {
  describe("kapalı epic", () => {
    it("hedef gününde kapalıysa 'Zamanında'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-05", guncel: kapali, hedefGunuDurumu: "Closed" },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Zamanında");
    });

    it("hedef gününde açıkken sonra kapandıysa 'Geç'", () => {
      const etiket = teslimEtiketi(
        {
          hedefGun: "2026-12-03",
          guncel: kapali,
          hedefGunuDurumu: "in progress",
        },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Geç");
    });

    it("hedef bugün ya da ileride ve kapalıysa 'Zamanında' (hedeften önce kapanmış)", () => {
      for (const hedefGun of ["2026-12-10", "2026-12-18"]) {
        const etiket = teslimEtiketi(
          { hedefGun, guncel: kapali, hedefGunuDurumu: null },
          SIMDI,
        );
        expect(etiket).toEqual({ tur: "zamaninda" });
      }
    });

    it("hedef geçmiş ve o günün statüsü yoksa 'Doğrulanamadı'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-03", guncel: kapali, hedefGunuDurumu: null },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe(DOGRULANAMADI_METNI);
    });
  });

  describe("açık epic", () => {
    it("hedefi bugün olan açık epic 'Bugün teslim edilecek'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-10", guncel: acik, hedefGunuDurumu: null },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Bugün teslim edilecek");
    });

    it("hedefi geçmiş açık epic 'Gecikmiş (N gün)'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-07", guncel: acik, hedefGunuDurumu: null },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "gecikmis", gun: 3 });
      expect(teslimEtiketiMetni(etiket)).toBe("Gecikmiş (3 gün)");
    });

    it("hedefi ileride olan açık epic 'Açık'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-18", guncel: acik, hedefGunuDurumu: null },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Açık");
    });

    it("hedef gününde kapalıyken yeniden açılan epic açık görünür", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-07", guncel: acik, hedefGunuDurumu: "closed" },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "gecikmis", gun: 3 });
    });

    it("engelli epic de açıktır", () => {
      const etiket = teslimEtiketi(
        {
          hedefGun: "2026-12-09",
          guncel: { durum: "BLOCKED", kapanisZamani: null },
          hedefGunuDurumu: null,
        },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "gecikmis", gun: 1 });
    });
  });

  it("hedef tarihi yoksa ya da epic bulunamıyorsa 'Doğrulanamadı'", () => {
    expect(
      teslimEtiketi(
        { hedefGun: null, guncel: acik, hedefGunuDurumu: null },
        SIMDI,
      ),
    ).toEqual({ tur: "dogrulanamadi" });
    expect(
      teslimEtiketi(
        { hedefGun: "2026-12-03", guncel: null, hedefGunuDurumu: "closed" },
        SIMDI,
      ),
    ).toEqual({ tur: "dogrulanamadi" });
  });

  it("gün Türkiye saatine göre: UTC'de dün olan gece yarısı sonrası bugündür", () => {
    // 2026-12-09T21:30Z = Türkiye'de 10 Aralık 00:30.
    const etiket = teslimEtiketi(
      { hedefGun: "2026-12-10", guncel: acik, hedefGunuDurumu: null },
      "2026-12-09T21:30:00.000Z",
    );
    expect(etiket).toEqual({ tur: "bugun" });
  });
});

describe("hedefGunuStatusu", () => {
  const kayitlar: StatuKaydi[] = [
    { zaman: "2026-12-02T20:00:00.000Z", durum: "closed" }, // TR 2 Aralık 23:00
    { zaman: "2026-12-03T06:00:00.000Z", durum: "in progress" },
    { zaman: "2026-12-03T18:00:00.000Z", durum: "review" },
    { zaman: "2026-12-03T22:30:00.000Z", durum: "closed" }, // TR 4 Aralık 01:30
  ];

  it("hedef günün son kaydındaki statüyü verir (Türkiye günü)", () => {
    expect(hedefGunuStatusu(kayitlar, "2026-12-03")).toBe("review");
  });

  it("o gün kayıt yoksa null", () => {
    expect(hedefGunuStatusu(kayitlar, "2026-12-01")).toBeNull();
    expect(hedefGunuStatusu([], "2026-12-03")).toBeNull();
  });

  it("kayıtların sırası sonucu değiştirmez", () => {
    expect(hedefGunuStatusu([...kayitlar].reverse(), "2026-12-03")).toBe(
      "review",
    );
  });
});

describe("teslimListesi", () => {
  const plan = planKaydiAl({
    sprintId: 6,
    kayitZamani: "2026-12-01T06:00:00.000Z",
    gorevler: [
      gorev("e1", "2026-12-03"),
      gorev("e2", "2026-12-03"),
      gorev("e3", "2026-12-10"),
      gorev("e4", "2026-12-07"),
      gorev("e5", "2026-12-04"),
    ],
  });

  const satirlar = teslimListesi(
    {
      plan,
      guncelDurumlar: new Map([
        ["e1", kapali],
        ["e2", kapali],
        ["e3", acik],
        ["e4", acik],
        ["e5", kapali],
      ]),
      statuKayitlari: new Map([
        ["e1", [{ zaman: "2026-12-03T12:00:00.000Z", durum: "closed" }]],
        ["e2", [{ zaman: "2026-12-03T12:00:00.000Z", durum: "in progress" }]],
        // e5'in hedef gününde kayıt yok.
        ["e5", [{ zaman: "2026-12-05T12:00:00.000Z", durum: "closed" }]],
      ]),
    },
    SIMDI,
  );

  it("her epic için hedef gün, o gündeki statü, kapanış ve etiket", () => {
    expect(
      satirlar.map((s) => [s.id, s.hedefGun, s.hedefGunuDurumu, s.metin]),
    ).toEqual([
      ["e1", "2026-12-03", "closed", "Zamanında"],
      ["e2", "2026-12-03", "in progress", "Geç"],
      ["e3", "2026-12-10", null, "Bugün teslim edilecek"],
      ["e4", "2026-12-07", null, "Gecikmiş (3 gün)"],
      ["e5", "2026-12-04", null, "Doğrulanamadı"],
    ]);
    expect(satirlar[0]).toMatchObject({
      ad: "Epic e1",
      ekip: "izleme",
      kapanisZamani: kapali.kapanisZamani,
    });
  });

  it("açık epic'in kapanış zamanı yok", () => {
    expect(satirlar.find((s) => s.id === "e4")?.kapanisZamani).toBeNull();
  });
});

function gorev(id: string, bitisTarihi: string) {
  return {
    id,
    ad: `Epic ${id}`,
    ustGorevId: null,
    ekip: "izleme",
    bitisTarihi,
    aktif: true,
  };
}
