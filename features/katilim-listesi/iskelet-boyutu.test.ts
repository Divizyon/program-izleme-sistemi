import { describe, expect, it } from "vitest";

import {
  ISKELET_ANAHTARI,
  ISKELET_BETIGI,
  iskeletBoyutuOku,
  iskeletBoyutuYaz,
} from "./iskelet-boyutu";

const kayit = (agac: number, trend: number, genislik: number) =>
  iskeletBoyutuYaz(agac, trend, genislik)!;

describe("iskeletBoyutuYaz", () => {
  it("yalnız üç sayı yazar (yuvarlanmış); geçersiz değerde null", () => {
    expect(JSON.parse(kayit(1095.4, 413.6, 1260.2))).toEqual({
      agac: 1095,
      trend: 414,
      genislik: 1260,
    });
    for (const kotu of [0, -1, Number.NaN, Number.POSITIVE_INFINITY])
      expect(iskeletBoyutuYaz(kotu, 400, 1200)).toBeNull();
    expect(iskeletBoyutuYaz(1000, 0, 1200)).toBeNull();
  });
});

describe("iskeletBoyutuOku", () => {
  it("kayıt yok, boş ya da bozuk JSON: null (varsayılan boy)", () => {
    expect(iskeletBoyutuOku(null, 1260)).toBeNull();
    expect(iskeletBoyutuOku("", 1260)).toBeNull();
    expect(iskeletBoyutuOku("{bozuk", 1260)).toBeNull();
    expect(iskeletBoyutuOku("42", 1260)).toBeNull();
    expect(
      iskeletBoyutuOku('{"agac":"x","trend":1,"genislik":1}', 1),
    ).toBeNull();
    expect(iskeletBoyutuOku('{"agac":1000}', 1260)).toBeNull();
  });

  it("genişlik benzerse kayıtlı yükseklikleri verir", () => {
    expect(iskeletBoyutuOku(kayit(1095, 414, 1260), 1260)).toEqual({
      agac: 1095,
      trend: 414,
    });
    // %10 içinde fark kabul.
    expect(iskeletBoyutuOku(kayit(1095, 414, 1260), 1160)).not.toBeNull();
  });

  it("genişlik %10'dan fazla farklıysa kayıt kullanılmaz", () => {
    expect(iskeletBoyutuOku(kayit(1095, 414, 1260), 1000)).toBeNull();
    expect(iskeletBoyutuOku(kayit(1095, 414, 1260), 1500)).toBeNull();
    expect(iskeletBoyutuOku(kayit(1095, 414, 1260), 0)).toBeNull();
  });

  it("ağaç varsayılan en azın altına inmez", () => {
    expect(iskeletBoyutuOku(kayit(500, 400, 1260), 1260)?.agac).toBe(720);
  });
});

describe("ISKELET_BETIGI (boyamadan önce çalışan betik)", () => {
  function calistir(ham: string | null, genislik: number) {
    const agac = { offsetWidth: genislik, style: { minHeight: "" } };
    const trend = { style: { minHeight: "" } };
    const depo = {
      getItem: (k: string) => (k === ISKELET_ANAHTARI ? ham : null),
    };
    const belge = {
      querySelector: (s: string) =>
        s === "[data-iskelet-agac]"
          ? agac
          : s === "[data-iskelet-trend]"
            ? trend
            : null,
    };
    new Function("localStorage", "document", ISKELET_BETIGI)(depo, belge);
    return { agac: agac.style.minHeight, trend: trend.style.minHeight };
  }

  it("kayıtlı boyutu uygular; bileşenle aynı sonuç", () => {
    const ham = kayit(1095, 414, 1260);
    expect(calistir(ham, 1260)).toEqual({ agac: "1095px", trend: "414px" });
    const oku = iskeletBoyutuOku(ham, 1260)!;
    expect(oku).toEqual({ agac: 1095, trend: 414 });
  });

  it("kayıt yok, bozuk ya da genişlik çok farklıysa dokunmaz", () => {
    const bos = { agac: "", trend: "" };
    expect(calistir(null, 1260)).toEqual(bos);
    expect(calistir("{bozuk", 1260)).toEqual(bos);
    expect(calistir(kayit(1095, 414, 1260), 900)).toEqual(bos);
  });

  it("ağaç varsayılan en azın altına inmez", () => {
    expect(calistir(kayit(500, 414, 1260), 1260).agac).toBe("720px");
  });
});
