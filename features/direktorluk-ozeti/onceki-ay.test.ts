import { describe, expect, it } from "vitest";

import {
  katilimAyKarsilastirmasi,
  ONCEKI_AY_OKUNAMADI,
  oncekiAyModeli,
} from "./onceki-ay";
import type { OncekiAyOkumasi } from "@/lib/onceki-ay-oku";

// E8-T07 / E8-T08 tamamlanma koşulları. Sentetik değerler.
const AN = new Date("2026-12-17T09:00:00Z");
const okuma = (
  d: Record<string, { deger: number; kismi: boolean }>,
): OncekiAyOkumasi => ({
  durum: "tamam",
  ay: "2026-11",
  degerler: new Map(Object.entries(d)),
});

describe("oncekiAyModeli", () => {
  it("%60 → %66: +6 puan, yukarı ok, iyi yönde; bugüne kadar etiketi", () => {
    const m = oncekiAyModeli(
      "katilim",
      66,
      okuma({ katilim_devam: { deger: 60, kismi: false } }),
      AN,
      null,
    );
    expect(m).toMatchObject({
      durum: "deger",
      buAyEtiketi: "Aralık 2026 (bugüne kadar)",
      oncekiAyEtiketi: "Kasım 2026",
      oncekiDeger: "%60",
      farkMetni: "+6 puan",
      isaret: "▲",
      anlamMetni: "iyi yönde",
    });
  });

  it("yanıt süresi artınca kötü yönde", () => {
    const saat = 60 * 60 * 1000;
    const m = oncekiAyModeli(
      "destek",
      5 * saat,
      okuma({ destek_ilk_yanit: { deger: 3 * saat, kismi: false } }),
      AN,
      null,
    );
    expect(m).toMatchObject({ isaret: "▲", anlamMetni: "kötü yönde" });
  });

  it("önceki ay satırı yoksa fark 0 değil 'önceki ay verisi yok'", () => {
    const m = oncekiAyModeli("uretim", 50, okuma({}), AN, null);
    expect(m).toMatchObject({
      oncekiDeger: null,
      farkMetni: "önceki ay verisi yok",
      isaret: null,
    });
  });

  it("Kasım kısmiyse 'kısmi veri (19–30 Kasım)'", () => {
    const m = oncekiAyModeli(
      "katilim",
      70,
      okuma({ katilim_devam: { deger: 65, kismi: true } }),
      AN,
      "2026-11-19",
    );
    expect(m).toMatchObject({ kismiEtiketi: "kısmi veri (19–30 Kasım)" });
  });

  it("tablo okunamazsa açık mesaj", () => {
    const m = oncekiAyModeli("katilim", 70, { durum: "hata" }, AN, null);
    expect(m).toEqual({
      durum: "mesaj",
      buAyEtiketi: "Aralık 2026 (bugüne kadar)",
      mesaj: ONCEKI_AY_OKUNAMADI,
    });
  });
});

describe("katilimAyKarsilastirmasi (182)", () => {
  it("önceki ay ve bu ay, kartın sayılarıyla", () => {
    const satirlar = katilimAyKarsilastirmasi(
      66,
      okuma({ katilim_devam: { deger: 60, kismi: false } }),
      AN,
      null,
    );
    expect(satirlar?.map((s) => s.degerler[0])).toEqual([60, 66]);
    expect(satirlar?.[0].ad).toContain("Kasım 2026");
  });
  it("önceki ay değeri yoksa null, sıfır değil", () => {
    const satirlar = katilimAyKarsilastirmasi(66, okuma({}), AN, null);
    expect(satirlar?.[0].degerler).toEqual([null]);
  });
  it("önceki ay okunamadıysa grafik yok", () => {
    expect(
      katilimAyKarsilastirmasi(66, { durum: "hata" }, AN, null),
    ).toBeNull();
  });
});
