import { describe, expect, it } from "vitest";

import { planKaydiAl } from "./sprint-baslangic-plani";
import {
  DOGRULANAMADI_METNI,
  teslimEtiketi,
  teslimEtiketiMetni,
  teslimListesi,
  type EpicGuncelDurumu,
} from "./teslim-etiketi";

// Türkiye saatiyle 10 Aralık 2026, 12:00.
const SIMDI = "2026-12-10T09:00:00.000Z";

function kapali(kapanisZamani: string | null): EpicGuncelDurumu {
  return { durum: "CLOSED", kapanisZamani };
}
const acik: EpicGuncelDurumu = { durum: "in progress", kapanisZamani: null };

describe("teslimEtiketi", () => {
  describe("kapalı epic: kapanış günü hedef günle karşılaştırılır", () => {
    it("hedef gününde kapanan epic 'Zamanında'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-05", guncel: kapali("2026-12-05T15:00:00.000Z") },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Zamanında");
    });

    it("hedeften önce kapanan epic 'Zamanında' (hedef ileride olsa da)", () => {
      for (const hedefGun of ["2026-12-05", "2026-12-18"]) {
        const etiket = teslimEtiketi(
          { hedefGun, guncel: kapali("2026-12-04T08:00:00.000Z") },
          SIMDI,
        );
        expect(etiket).toEqual({ tur: "zamaninda" });
      }
    });

    it("hedeften sonra kapanan epic 'Geç'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-03", guncel: kapali("2026-12-05T10:00:00.000Z") },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Geç");
    });

    it("kapalı ama kapanış tarihi boşsa 'Doğrulanamadı'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-03", guncel: kapali(null) },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe(DOGRULANAMADI_METNI);
    });

    it("kapanış günü Türkiye saatine göre", () => {
      // 2026-12-05T21:30Z = Türkiye'de 6 Aralık 00:30: hedef 5 Aralık → Geç.
      expect(
        teslimEtiketi(
          {
            hedefGun: "2026-12-05",
            guncel: kapali("2026-12-05T21:30:00.000Z"),
          },
          SIMDI,
        ),
      ).toEqual({ tur: "gec" });
      // 2026-12-05T20:30Z = Türkiye'de 5 Aralık 23:30 → Zamanında.
      expect(
        teslimEtiketi(
          {
            hedefGun: "2026-12-05",
            guncel: kapali("2026-12-05T20:30:00.000Z"),
          },
          SIMDI,
        ),
      ).toEqual({ tur: "zamaninda" });
    });

    it("durum büyük/küçük harf fark etmez", () => {
      const etiket = teslimEtiketi(
        {
          hedefGun: "2026-12-05",
          guncel: { durum: "Closed", kapanisZamani: "2026-12-04T08:00:00Z" },
        },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "zamaninda" });
    });
  });

  describe("açık epic", () => {
    it("hedefi bugün olan açık epic 'Bugün teslim edilecek'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-10", guncel: acik },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Bugün teslim edilecek");
    });

    it("hedefi geçmiş açık epic 'Gecikmiş (N gün)'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-07", guncel: acik },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "gecikmis", gun: 3 });
      expect(teslimEtiketiMetni(etiket)).toBe("Gecikmiş (3 gün)");
    });

    it("hedefi ileride olan açık epic 'Açık'", () => {
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-18", guncel: acik },
        SIMDI,
      );
      expect(teslimEtiketiMetni(etiket)).toBe("Açık");
    });

    it("yeniden açılan epic açık görünür (eski kapanış tarihi olsa da)", () => {
      const etiket = teslimEtiketi(
        {
          hedefGun: "2026-12-07",
          guncel: {
            durum: "in progress",
            kapanisZamani: "2026-12-06T10:00:00.000Z",
          },
        },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "gecikmis", gun: 3 });
    });

    it("engelli epic de açıktır", () => {
      const etiket = teslimEtiketi(
        {
          hedefGun: "2026-12-09",
          guncel: { durum: "BLOCKED", kapanisZamani: null },
        },
        SIMDI,
      );
      expect(etiket).toEqual({ tur: "gecikmis", gun: 1 });
    });

    it("bugün Türkiye saatine göre: UTC'de dün olan gece yarısı sonrası bugündür", () => {
      // 2026-12-09T21:30Z = Türkiye'de 10 Aralık 00:30.
      const etiket = teslimEtiketi(
        { hedefGun: "2026-12-10", guncel: acik },
        "2026-12-09T21:30:00.000Z",
      );
      expect(etiket).toEqual({ tur: "bugun" });
    });
  });

  it("hedef tarihi yoksa ya da epic bulunamıyorsa 'Doğrulanamadı'", () => {
    expect(teslimEtiketi({ hedefGun: null, guncel: acik }, SIMDI)).toEqual({
      tur: "dogrulanamadi",
    });
    expect(
      teslimEtiketi({ hedefGun: "2026-12-03", guncel: null }, SIMDI),
    ).toEqual({ tur: "dogrulanamadi" });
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
        ["e1", kapali("2026-12-02T12:00:00.000Z")],
        ["e2", kapali("2026-12-05T12:00:00.000Z")],
        ["e3", acik],
        ["e4", acik],
        ["e5", kapali(null)],
      ]),
    },
    SIMDI,
  );

  it("her epic için hedef gün, kapanış tarihi ve etiket", () => {
    expect(
      satirlar.map((s) => [s.id, s.hedefGun, s.kapanisZamani, s.metin]),
    ).toEqual([
      ["e1", "2026-12-03", "2026-12-02T12:00:00.000Z", "Zamanında"],
      ["e2", "2026-12-03", "2026-12-05T12:00:00.000Z", "Geç"],
      ["e3", "2026-12-10", null, "Bugün teslim edilecek"],
      ["e4", "2026-12-07", null, "Gecikmiş (3 gün)"],
      ["e5", "2026-12-04", null, "Doğrulanamadı"],
    ]);
    expect(satirlar[0]).toMatchObject({ ad: "Epic e1", ekip: "izleme" });
  });

  it("plandaki epic izleme.tasks'ta yoksa 'Doğrulanamadı'", () => {
    const [satir] = teslimListesi(
      {
        plan: planKaydiAl({
          sprintId: 6,
          kayitZamani: "2026-12-01T06:00:00.000Z",
          gorevler: [gorev("silinen", "2026-12-03")],
        }),
        guncelDurumlar: new Map(),
      },
      SIMDI,
    );
    expect(satir).toMatchObject({
      kapanisZamani: null,
      metin: "Doğrulanamadı",
    });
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
