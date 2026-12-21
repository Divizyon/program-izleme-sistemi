import { describe, expect, it } from "vitest";

import {
  formatDegisim,
  haftalikDegisim,
  karsilastirilanHaftalar,
} from "./degisim";

describe("haftalikDegisim", () => {
  it("%80'den %74'e inen ekipte 6 puan düşüş verir", () => {
    expect(haftalikDegisim(74, 80)).toEqual({ puan: -6, yon: "dusus" });
  });

  it("oran artınca artış verir", () => {
    expect(haftalikDegisim(82.5, 80)).toEqual({ puan: 2.5, yon: "artis" });
  });

  it("oran aynı kalınca değişmedi verir", () => {
    expect(haftalikDegisim(80, 80)).toEqual({ puan: 0, yon: "degismedi" });
  });

  it("önceki hafta verisi yoksa null döner", () => {
    expect(haftalikDegisim(74, null)).toBeNull();
  });

  it("mevcut hafta oranı yoksa null döner", () => {
    expect(haftalikDegisim(null, 80)).toBeNull();
  });

  it("farkı ekranda görünen yuvarlanmış oranlardan hesaplar", () => {
    // Ekranda %77,8 ve %71,9 görünür; fark 5,9 puan olmalı.
    expect(haftalikDegisim(77.84, 71.86)).toEqual({ puan: 5.9, yon: "artis" });
  });

  it("kayan nokta hatası bırakmaz", () => {
    expect(haftalikDegisim(70.3, 70.1)?.puan).toBe(0.2);
  });

  it("yuvarlama sonrası fark sıfırsa değişmedi sayar", () => {
    expect(haftalikDegisim(80.04, 79.96)).toEqual({
      puan: 0,
      yon: "degismedi",
    });
  });
});

describe("formatDegisim", () => {
  it("düşüşü '−6 puan, düşüş' olarak yazar", () => {
    expect(formatDegisim(haftalikDegisim(74, 80))).toBe("−6 puan, düşüş");
  });

  it("artışı ondalıkla ve Türkçe virgülle yazar", () => {
    expect(formatDegisim(haftalikDegisim(82.5, 80))).toBe("+2,5 puan, artış");
  });

  it("değişim yoksa işaretsiz yazar", () => {
    expect(formatDegisim(haftalikDegisim(80, 80))).toBe("0 puan, değişmedi");
  });

  it("ilk haftada '—' yazar", () => {
    expect(formatDegisim(haftalikDegisim(74, null))).toBe("—");
  });
});

describe("karşılaştırılan haftalar (Tech Lead kararı, 8 Aralık)", () => {
  it("son biten hafta ve ondan önceki hafta; devam eden hafta girmez", () => {
    expect(karsilastirilanHaftalar("2026-12-16")).toEqual({
      mevcut: { baslangic: "2026-12-07", bitis: "2026-12-13" },
      onceki: { baslangic: "2026-11-30", bitis: "2026-12-06" },
    });
  });

  it("Pazartesi ve Pazar aynı haftanın sonucunu verir", () => {
    expect(karsilastirilanHaftalar("2026-12-14")).toEqual(
      karsilastirilanHaftalar("2026-12-20"),
    );
  });

  it("ay ve yıl geçişi", () => {
    expect(karsilastirilanHaftalar("2027-01-06").mevcut).toEqual({
      baslangic: "2026-12-28",
      bitis: "2027-01-03",
    });
  });
});
