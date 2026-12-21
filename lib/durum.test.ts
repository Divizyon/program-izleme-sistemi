import { describe, expect, it } from "vitest";

import {
  DURUM_ETIKETLERI,
  durumEtiketi,
  durumSiniflandir,
  karsilastirmaOrani,
} from "./durum";

describe("durumSiniflandir (eşik 80)", () => {
  // Task'taki tamamlanma koşulu
  it("79,4 Kritik çıkar", () => {
    expect(durumSiniflandir(79.4, 80)).toBe("kritik");
  });

  it("80,2 Sınırda çıkar", () => {
    expect(durumSiniflandir(80.2, 80)).toBe("sinirda");
  });

  it("81 Normal çıkar", () => {
    expect(durumSiniflandir(81, 80)).toBe("normal");
  });

  it("tam eşikte Sınırda çıkar", () => {
    expect(durumSiniflandir(80, 80)).toBe("sinirda");
  });

  it(",5 yukarı yuvarlanır: 79,5 Sınırda, 80,5 Normal", () => {
    expect(durumSiniflandir(79.5, 80)).toBe("sinirda");
    expect(durumSiniflandir(80.5, 80)).toBe("normal");
  });

  it("ekranda %79,5 görünen oran (79,46) Sınırda sayılır", () => {
    expect(durumSiniflandir(79.46, 80)).toBe("sinirda");
  });

  it("devam kuralından gelen kesirli oranla çalışır (7/9 = %77,8)", () => {
    expect(durumSiniflandir((7 / 9) * 100, 80)).toBe("kritik");
  });

  it("oran yoksa durum yoktur", () => {
    expect(durumSiniflandir(null, 80)).toBeNull();
  });

  it("eşik değişince sonuç değişir", () => {
    expect(durumSiniflandir(75, 80)).toBe("kritik");
    expect(durumSiniflandir(75, 75)).toBe("sinirda");
    expect(durumSiniflandir(75, 70)).toBe("normal");
  });

  it("uç değerlerde çalışır", () => {
    expect(durumSiniflandir(0, 0)).toBe("sinirda");
    expect(durumSiniflandir(100, 100)).toBe("sinirda");
    expect(durumSiniflandir(0, 1)).toBe("kritik");
  });
});

describe("karsilastirmaOrani", () => {
  it("önce bir ondalığa, sonra tam sayıya yuvarlar", () => {
    expect(karsilastirmaOrani(79.44)).toBe(79);
    expect(karsilastirmaOrani(79.45)).toBe(80);
  });
});

describe("durum etiketleri", () => {
  it("her durumun metni, ikonu ve rengi birbirinden farklı", () => {
    const etiketler = Object.values(DURUM_ETIKETLERI);
    for (const alan of ["metin", "ikon", "renk"] as const) {
      expect(new Set(etiketler.map((e) => e[alan])).size).toBe(3);
    }
  });

  it("durum yoksa etiket yoktur", () => {
    expect(durumEtiketi(null)).toBeNull();
    expect(durumEtiketi("kritik")?.metin).toBe("Kritik");
  });
});
