import { describe, expect, it } from "vitest";

import {
  ayEtiketi,
  aylikDegisim,
  istanbulAyi,
  oncekiAy,
  type Metrik,
} from "./aylik-degisim";

const KATILIM: Metrik = { tur: "oran", iyiYon: "artis" };
const TALEP: Metrik = { tur: "sayi", iyiYon: "artis" };
const YANIT_SURESI: Metrik = { tur: "sure", iyiYon: "azalis" };
const SAAT = 60 * 60 * 1000;

describe("ay · Europe/Istanbul", () => {
  it("ay Türkiye saatine göre: 30 Kasım 21:30 UTC Aralık'tır", () => {
    expect(istanbulAyi(new Date("2026-11-30T20:59:00Z"))).toBe("2026-11");
    expect(istanbulAyi(new Date("2026-11-30T21:00:00Z"))).toBe("2026-12");
  });

  it("önceki ay; Ocak'tan önce geçen yılın Aralık'ı", () => {
    expect(oncekiAy("2026-12")).toBe("2026-11");
    expect(oncekiAy("2027-01")).toBe("2026-12");
  });

  it("içinde bulunulan ay 'bugüne kadar' etiketi alır (AC-5)", () => {
    expect(ayEtiketi("2026-12", "2026-12")).toBe("Aralık 2026 (bugüne kadar)");
    expect(ayEtiketi("2026-11", "2026-12")).toBe("Kasım 2026");
  });
});

describe("aylikDegisim · E8-T07", () => {
  it('%60 → %66 "+6 puan" yazıyor, iyi yönde (AC-2)', () => {
    expect(aylikDegisim(KATILIM, 66, 60)).toEqual({
      durum: "var",
      fark: 6,
      yon: "artis",
      anlam: "iyi",
      farkMetni: "+6 puan",
      aciklama: "Önceki aya göre 6 puan arttı, iyi yönde.",
    });
  });

  it("oran düşünce kötü yönde; fark bir ondalıkla", () => {
    expect(aylikDegisim(KATILIM, 57.75, 60)).toMatchObject({
      fark: -2.3,
      yon: "azalis",
      anlam: "kotu",
      farkMetni: "−2,3 puan",
    });
  });

  it("sayılarda adet farkı", () => {
    expect(aylikDegisim(TALEP, 9, 12)).toMatchObject({
      farkMetni: "−3 adet",
      anlam: "kotu",
    });
  });

  it("yanıt süresi arttığında kötü yönde gösteriliyor (AC-3); fark saat", () => {
    expect(aylikDegisim(YANIT_SURESI, 5.5 * SAAT, 3 * SAAT)).toMatchObject({
      fark: 2.5,
      yon: "artis",
      anlam: "kotu",
      farkMetni: "+2,5 saat",
      aciklama: "Önceki aya göre 2,5 saat arttı, kötü yönde.",
    });
    expect(aylikDegisim(YANIT_SURESI, 2 * SAAT, 3 * SAAT)).toMatchObject({
      anlam: "iyi",
    });
  });

  it("yarım iki yönde de sıfırdan uzağa yuvarlanır", () => {
    expect(aylikDegisim(KATILIM, 62.25, 60)).toMatchObject({ fark: 2.3 });
    expect(aylikDegisim(KATILIM, 57.75, 60)).toMatchObject({ fark: -2.3 });
  });

  it("kayan nokta farkı yarımı aşağı çekmez", () => {
    // 82,35 − 82 = 0,34999…; 1,15 − 1 = 0,14999…
    expect(aylikDegisim(KATILIM, 82.35, 82)).toMatchObject({ fark: 0.4 });
    expect(aylikDegisim(KATILIM, 81.65, 82)).toMatchObject({ fark: -0.4 });
    expect(aylikDegisim(KATILIM, 1.15, 1)).toMatchObject({ fark: 0.2 });
    expect(aylikDegisim(KATILIM, 0.85, 1)).toMatchObject({ fark: -0.2 });
    expect(aylikDegisim(KATILIM, 100.05, 100)).toMatchObject({ fark: 0.1 });
    expect(aylikDegisim(TALEP, 1000.15, 1000)).toMatchObject({ fark: 0.2 });
  });

  it("yarımın altındaki değer yukarı yuvarlanmaz", () => {
    expect(aylikDegisim(KATILIM, 60.34, 60)).toMatchObject({ fark: 0.3 });
    expect(aylikDegisim(KATILIM, 60.349, 60)).toMatchObject({ fark: 0.3 });
  });

  it("yuvarlanmış fark 0 ise değişmedi, nötr", () => {
    expect(aylikDegisim(KATILIM, 60.02, 60)).toMatchObject({
      fark: 0,
      yon: "degismedi",
      anlam: "notr",
      farkMetni: "0 puan",
      aciklama: "Önceki aya göre değişmedi.",
    });
  });

  it("yön renk olmadan da metinden anlaşılıyor (AC-4)", () => {
    const d = aylikDegisim(KATILIM, 50, 60);
    if (d.durum !== "var") throw new Error("değişim yok");
    expect(d.farkMetni.startsWith("−")).toBe(true);
    expect(d.aciklama).toContain("azaldı");
  });

  it("içinde bulunulan ayın değeri yoksa değişim yok", () => {
    expect(aylikDegisim(KATILIM, null, 60)).toEqual({ durum: "yok" });
  });

  it("önceki ayın değeri yoksa onceki_yok (metni E8-T08)", () => {
    expect(aylikDegisim(KATILIM, 66, null)).toEqual({ durum: "onceki_yok" });
  });
});
