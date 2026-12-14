import { describe, expect, it } from "vitest";

import { uyarilariUzlastir, type KayitliUyari } from "./uyari";
import {
  suresiAsildiMi,
  TALEP_YANIT_BEKLIYOR,
  talepYanitBekliyorDurumlari,
  type BekleyenTalep,
} from "./uyari-talep-yanit-bekliyor";

// Türkiye saati (UTC+3). Şimdi: 14 Aralık 2026 10:00.
const SIMDI = new Date("2026-12-14T10:00:00+03:00");
const ESIK = 10;

const talep = (ek: Partial<BekleyenTalep> = {}): BekleyenTalep => ({
  ekipId: 1,
  // 12 gün önce: 10 günü aşmış.
  acilisZamani: "2026-12-02T10:00:00+03:00",
  ilkYanitZamani: null,
  durum: "open",
  ...ek,
});
const yanitli = (ek: Partial<BekleyenTalep> = {}) =>
  talep({ ilkYanitZamani: "2026-12-13T09:00:00+03:00", ...ek });

const durumlar = (talepler: BekleyenTalep[], simdi = SIMDI) =>
  talepYanitBekliyorDurumlari(talepler, { simdi, esikGun: ESIK });

describe("talepYanitBekliyorDurumlari · E7-T02", () => {
  it("10 günü aşmış 2 talebi olan ekipte uyarı 2 gösteriyor", () => {
    expect(durumlar([talep(), talep()])).toEqual([
      {
        tur: TALEP_YANIT_BEKLIYOR,
        konu: { tur: "ekip", id: "1" },
        ekipRef: "1",
        aciklama: "2 talep 10 günden uzun süredir yanıt bekliyor.",
        deger: 2,
        esik: 10,
        baglanti: "/program/ilerleme",
      },
    ]);
  });

  it("biri yanıtlanınca 1 oluyor; ikisi de yanıtlanınca uyarı kapanıyor (E7-T01 ile)", () => {
    const hesapla = (kayit: KayitliUyari[], t: BekleyenTalep[], an: Date) => {
      const d = uyarilariUzlastir(kayit, durumlar(t, an), {
        simdi: an,
        hesaplananTurler: new Set([TALEP_YANIT_BEKLIYOR]),
        devreDisiKatilimcilar: new Set(),
      });
      const sonraki: KayitliUyari[] = kayit.map((u) => {
        const g = d.guncellenecek.find((x) => x.id === u.id);
        const k = d.kapanacak.find((x) => x.id === u.id);
        return {
          ...u,
          ...(g && { deger: g.deger, aciklama: g.aciklama }),
          ...(k && {
            durum: "kapali" as const,
            kapanma: k.kapanma,
            kapanmaNedeni: k.neden,
          }),
        };
      });
      d.acilacak.forEach((a, i) =>
        sonraki.push({
          ...a,
          id: `u${i}`,
          durum: "acik",
          kapanma: null,
          kapanmaNedeni: null,
        }),
      );
      return sonraki;
    };

    let kayit = hesapla([], [talep(), talep()], SIMDI);
    expect(kayit).toMatchObject([{ durum: "acik", deger: 2 }]);

    kayit = hesapla(kayit, [yanitli(), talep()], SIMDI);
    expect(kayit).toMatchObject([{ durum: "acik", deger: 1 }]);
    expect(kayit[0].aciklama).toBe(
      "1 talep 10 günden uzun süredir yanıt bekliyor.",
    );

    kayit = hesapla(kayit, [yanitli(), yanitli()], SIMDI);
    expect(kayit).toMatchObject([
      { durum: "kapali", kapanmaNedeni: "resolved" },
    ]);
  });

  it("cancelled talep sayılmıyor", () => {
    expect(durumlar([talep({ durum: "cancelled" }), talep()])[0].deger).toBe(1);
    expect(durumlar([talep({ durum: "cancelled" })])).toEqual([]);
  });

  it("süreyi aşmamış talep ve ekibi olmayan talep sayılmıyor", () => {
    expect(
      durumlar([
        talep({ acilisZamani: "2026-12-10T10:00:00+03:00" }),
        talep({ ekipId: null }),
      ]),
    ).toEqual([]);
  });

  it("tam 10 gün aşmış sayılmıyor; bir dakika fazlası sayılıyor", () => {
    expect(
      suresiAsildiMi(
        talep({ acilisZamani: "2026-12-04T10:00:00+03:00" }),
        SIMDI,
        ESIK,
      ),
    ).toBe(false);
    expect(
      suresiAsildiMi(
        talep({ acilisZamani: "2026-12-04T09:59:00+03:00" }),
        SIMDI,
        ESIK,
      ),
    ).toBe(true);
  });

  it("ekipler ayrı sayılıyor; uyarıda talep sahibi ve içeriği yok, yalnızca sayı ve süre", () => {
    const sonuc = durumlar([talep(), talep({ ekipId: 2 }), talep()]);
    expect(sonuc.map((d) => [d.konu.id, d.ekipRef, d.deger])).toEqual([
      ["1", "1", 2],
      ["2", "2", 1],
    ]);
    for (const d of sonuc) {
      expect(Object.keys(d).sort()).toEqual(
        [
          "aciklama",
          "baglanti",
          "deger",
          "ekipRef",
          "esik",
          "konu",
          "tur",
        ].sort(),
      );
      expect(Object.keys(d.konu).sort()).toEqual(["id", "tur"]);
      expect(d.konu.tur).toBe("ekip");
    }
  });
});
