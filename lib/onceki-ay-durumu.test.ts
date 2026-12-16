import { describe, expect, it } from "vitest";

import type { Metrik } from "./aylik-degisim";
import {
  buAyYeni360DonemiVarMi,
  gelisimDonemMesaji,
  kismiAralik,
  kismiVeriEtiketi,
  oncekiAyAlani,
} from "./onceki-ay-durumu";

const KATILIM: Metrik = { tur: "oran", iyiYon: "artis" };

describe("kısmi aralık · E8-T08 AC-2", () => {
  it('Kasım kısmi: "kısmi veri (19–30 Kasım)"', () => {
    expect(kismiVeriEtiketi("2026-11", "2026-11-19")).toBe(
      "kısmi veri (19–30 Kasım)",
    );
  });

  it("ayın son günü aya göre: Şubat 28/29, Aralık 31", () => {
    expect(kismiAralik("2027-02", "2027-02-10")).toBe("10–28 Şubat");
    expect(kismiAralik("2028-02", "2028-02-10")).toBe("10–29 Şubat");
    expect(kismiAralik("2026-12", "2026-12-04")).toBe("4–31 Aralık");
  });

  it("başlangıç günü başka aydaysa ya da geçersizse hata", () => {
    expect(() => kismiAralik("2026-11", "2026-12-01")).toThrow();
    expect(() => kismiAralik("2026-11", "2026-11-31")).toThrow();
    expect(() => kismiAralik("2026-13", "2026-13-01")).toThrow();
  });
});

describe("oncekiAyAlani · E8-T08", () => {
  it("önceki ay verisi yoksa fark 0 değil 'önceki ay verisi yok' (AC-1)", () => {
    const a = oncekiAyAlani({
      metrik: KATILIM,
      simdiki: 66,
      onceki: null,
      buAy: "2026-12",
      kismiBaslangic: null,
    });
    expect(a.farkMetni).toBe("önceki ay verisi yok");
    expect(a.farkMetni).not.toMatch(/\b0\b/);
    expect(a.oncekiDeger).toBeNull();
    expect(a.kismiEtiketi).toBeNull();
    expect(a.degisim).toEqual({ durum: "onceki_yok" });
  });

  it("Kasım–Aralık: Kasım değerinin yanında kısmi etiketi, fark yine yazar (AC-2)", () => {
    const a = oncekiAyAlani({
      metrik: KATILIM,
      simdiki: 66,
      onceki: { deger: 60, kismi: true },
      buAy: "2026-12",
      kismiBaslangic: "2026-11-19",
    });
    expect(a).toMatchObject({
      oncekiAyEtiketi: "Kasım 2026",
      oncekiDeger: 60,
      kismiEtiketi: "kısmi veri (19–30 Kasım)",
      farkMetni: "+6 puan",
    });
  });

  it("kısmi ama başlangıç günü bilinmiyorsa yalnız 'kısmi veri'", () => {
    const a = oncekiAyAlani({
      metrik: KATILIM,
      simdiki: 66,
      onceki: { deger: 60, kismi: true },
      buAy: "2026-12",
      kismiBaslangic: null,
    });
    expect(a.kismiEtiketi).toBe("kısmi veri");
  });

  it("tam ayda kısmi etiketi yok", () => {
    const a = oncekiAyAlani({
      metrik: KATILIM,
      simdiki: 66,
      onceki: { deger: 66, kismi: false },
      buAy: "2027-01",
      kismiBaslangic: "2026-12-01",
    });
    expect(a).toMatchObject({
      oncekiAyEtiketi: "Aralık 2026",
      kismiEtiketi: null,
      farkMetni: "0 puan",
    });
  });

  it("bu ayın değeri yoksa fark alanı boş", () => {
    const a = oncekiAyAlani({
      metrik: KATILIM,
      simdiki: null,
      onceki: { deger: 60, kismi: false },
      buAy: "2026-12",
      kismiBaslangic: null,
    });
    expect(a.farkMetni).toBeNull();
    expect(a.oncekiDeger).toBe(60);
  });
});

describe("360° dönemi · E8-T08 AC-3", () => {
  it("bu ay yayımlanan dönem yoksa gelişim kartında mesaj", () => {
    expect(gelisimDonemMesaji(["2026-11-25T10:00:00Z", null], "2026-12")).toBe(
      "Bu ay yeni 360° dönemi yok.",
    );
  });

  it("bu ay yayımlanan dönem varsa mesaj yok", () => {
    expect(gelisimDonemMesaji(["2026-12-05T10:00:00Z"], "2026-12")).toBeNull();
  });

  it("ay Türkiye saatine göre: 30 Kasım 21:30 UTC Aralık'tır", () => {
    expect(buAyYeni360DonemiVarMi(["2026-11-30T21:30:00Z"], "2026-12")).toBe(
      true,
    );
    expect(buAyYeni360DonemiVarMi(["2026-11-30T20:30:00Z"], "2026-12")).toBe(
      false,
    );
  });

  it("yayım anı bilinmeyen ya da bozuk dönem sayılmaz; liste boşsa mesaj", () => {
    expect(buAyYeni360DonemiVarMi([null, "bozuk"], "2026-12")).toBe(false);
    expect(gelisimDonemMesaji([], "2026-12")).toBe(
      "Bu ay yeni 360° dönemi yok.",
    );
  });
});
