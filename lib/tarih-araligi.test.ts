import { describe, expect, it } from "vitest";

import { bireyselDevam, type DevamKaydi } from "./devam";
import { ortakFiltreyiOku, programGunleriniSuz } from "./ortak-filtre";
import {
  aralikMetni,
  aralikProgramIcindeMi,
  programSiniri,
  seciciSinirlari,
  tarihiProgramaSinirla,
} from "./tarih-araligi";

const SINIR = { ilk: "2026-11-30", son: "2026-12-13" };

function oku(parametreler: Record<string, string>) {
  return ortakFiltreyiOku(parametreler, { ekipler: [] });
}

describe("programSiniri", () => {
  it("en erken ve en geç program günü, sıradan bağımsız", () => {
    expect(
      programSiniri(["2026-12-03", "2026-11-30", "2026-12-13", "2026-12-01"]),
    ).toEqual(SINIR);
  });

  it("program günü yoksa null", () => {
    expect(programSiniri([])).toBeNull();
  });
});

describe("aralikMetni (AC-36.1)", () => {
  it("ay adı değil sayı görünüyor", () => {
    const metin = aralikMetni(
      oku({ baslangic: "2026-12-01", bitis: "2026-12-07" }).tarih,
    );
    expect(metin).toBe("01.12.2026 – 07.12.2026");
    expect(metin).not.toMatch(/Aralık/);
  });

  it("aralık yoksa Tüm Program", () => {
    expect(aralikMetni(oku({}).tarih)).toBe("Tüm Program");
  });
});

describe("seciciSinirlari (AC-36.2)", () => {
  it("program başlangıcından önce ve bitişinden sonra gün seçilemiyor", () => {
    const s = seciciSinirlari(SINIR, "", "");
    expect(s.baslangic).toEqual({ min: "2026-11-30", max: "2026-12-13" });
    expect(s.bitis).toEqual({ min: "2026-11-30", max: "2026-12-13" });
  });

  it("bitiş başlangıçtan önce seçilemiyor; başlangıç bitişten sonra seçilemiyor", () => {
    const s = seciciSinirlari(SINIR, "2026-12-03", "2026-12-10");
    expect(s.bitis.min).toBe("2026-12-03");
    expect(s.baslangic.max).toBe("2026-12-10");
  });

  it("program sınırı bilinmiyorsa yalnızca iki alan birbirini sınırlıyor", () => {
    expect(seciciSinirlari(null, "2026-12-03", "")).toEqual({
      baslangic: { min: undefined, max: undefined },
      bitis: { min: "2026-12-03", max: undefined },
    });
  });
});

describe("tarihiProgramaSinirla (AC-36.2)", () => {
  it("program içindeki aralık korunuyor", () => {
    const filtre = oku({ baslangic: "2026-11-30", bitis: "2026-12-13" });
    expect(tarihiProgramaSinirla(filtre, SINIR)).toBe(filtre);
  });

  it("program öncesine ya da sonrasına taşan aralık Tüm Program'a düşüyor", () => {
    for (const p of [
      { baslangic: "2026-11-29", bitis: "2026-12-05" },
      { baslangic: "2026-12-05", bitis: "2026-12-14" },
    ]) {
      expect(tarihiProgramaSinirla(oku(p), SINIR).tarih).toEqual({
        tur: "tum-program",
      });
    }
  });

  it("bitiş başlangıçtan önceyse ortak filtre zaten Tüm Program veriyor", () => {
    expect(oku({ baslangic: "2026-12-07", bitis: "2026-12-01" }).tarih).toEqual(
      { tur: "tum-program" },
    );
  });

  it("program sınırı bilinmiyorsa filtre değişmiyor", () => {
    const filtre = oku({ baslangic: "2020-01-01", bitis: "2020-01-02" });
    expect(tarihiProgramaSinirla(filtre, null)).toBe(filtre);
  });

  it("aralikProgramIcindeMi: Tüm Program her zaman geçerli", () => {
    expect(aralikProgramIcindeMi({ tur: "tum-program" }, SINIR)).toBe(true);
  });
});

describe("bir haftalık aralıkta oran (AC-36.3)", () => {
  // İki hafta: 30 Kasım–6 Aralık ve 7–13 Aralık, hafta içi program günleri.
  const PROGRAM = [
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-07",
    "2026-12-08",
    "2026-12-09",
    "2026-12-10",
    "2026-12-11",
  ];
  // İlk hafta hep katıldı, ikinci hafta yalnızca bir gün.
  const kayitlar: DevamKaydi[] = [
    ...PROGRAM.slice(0, 5).map((gun) => ({
      katilimciId: "a",
      gun,
      durum: "attended" as const,
    })),
    { katilimciId: "a", gun: "2026-12-07", durum: "attended" },
  ];
  const ortak = {
    basariliSenkronGunleri: new Set(PROGRAM),
    kayitlar,
    bugun: "2026-12-13",
  };

  it("oran yalnızca o haftanın program günleriyle hesaplanıyor", () => {
    const filtre = oku({ baslangic: "2026-12-07", bitis: "2026-12-13" });
    const devam = bireyselDevam("a", {
      ...ortak,
      programGunleri: programGunleriniSuz(filtre, PROGRAM),
    });
    expect(devam).toMatchObject({
      katildi: 1,
      katilmadi: 4,
      payda: 5,
      oran: 20,
    });
  });

  it("Tüm Program'da bütün program günleri sayılıyor", () => {
    const devam = bireyselDevam("a", {
      ...ortak,
      programGunleri: programGunleriniSuz(oku({}), PROGRAM),
    });
    expect(devam).toMatchObject({ katildi: 6, payda: 10, oran: 60 });
  });
});
