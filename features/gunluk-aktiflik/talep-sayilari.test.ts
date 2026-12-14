import { describe, expect, it } from "vitest";

import type { GunlukTalepVerisi } from "@/lib/gunluk-talep-okuma";

import {
  haftalikTalepSayilari,
  talepGorunumu,
  talepSayilari,
  talepTuruSecimi,
} from "./talep-sayilari";

// Test verisi Türkiye saatiyle (UTC+3). 7–13 Aralık 2026 bir hafta
// (Pazartesi–Pazar), 14–20 Aralık sonraki hafta.
const SAAT = 3_600_000;
let sira = 0;
const talep = (ek: Partial<GunlukTalepVerisi> = {}): GunlukTalepVerisi => ({
  talepId: `t${++sira}`,
  tur: "support",
  turGrubu: "destek",
  acilisZamani: "2026-12-08T10:00:00+03:00",
  acilisGunu: "2026-12-08",
  donemId: 1,
  ilkYanitZamani: null,
  yanitDurumu: "bekliyor",
  yanitSuresiMs: null,
  durum: "open",
  durumGecmisi: [],
  yenidenAcildi: false,
  ...ek,
});
const yanitli = (saat: number, ek: Partial<GunlukTalepVerisi> = {}) =>
  talep({
    ilkYanitZamani: "2026-12-08T12:00:00+03:00",
    yanitDurumu: "yanitlandi",
    yanitSuresiMs: saat * SAAT,
    ...ek,
  });

describe("talepSayilari", () => {
  it("gelen, yanıtlanan ve bekleyen; yanıtlanan + bekleyen = gelen", () => {
    const s = talepSayilari([yanitli(1), yanitli(3), talep(), talep()]);
    expect(s).toMatchObject({ gelen: 4, yanitlanan: 2, bekleyen: 2 });
    expect(s.yanitlanan + s.bekleyen).toBe(s.gelen);
  });

  it("ortalama yanıt süresi açılış → ilk yanıt; bekleyen ortalamaya girmez", () => {
    // (1 sa + 3 sa) / 2 = 2 sa
    expect(
      talepSayilari([yanitli(1), yanitli(3), talep()]).ortalamaYanitMs,
    ).toBe(2 * SAAT);
    expect(talepSayilari([talep()]).ortalamaYanitMs).toBeNull();
  });

  it("ilk yanıtı verilmiş ama çözülmemiş talep yanıtlandı sayılır", () => {
    expect(talepSayilari([yanitli(1, { durum: "claimed" })]).yanitlanan).toBe(
      1,
    );
  });

  it("yeniden açılan talepte süre ilk yanıttan, değişmez", () => {
    expect(
      talepSayilari([yanitli(2, { yenidenAcildi: true, durum: "open" })])
        .ortalamaYanitMs,
    ).toBe(2 * SAAT);
  });

  it("geri alınan (cancelled) talep hiçbir sayıya girmez", () => {
    const s = talepSayilari([talep({ durum: "cancelled" }), yanitli(1)]);
    expect(s).toMatchObject({ gelen: 1, yanitlanan: 1, bekleyen: 0 });
  });
});

describe("haftalikTalepSayilari", () => {
  it("Pazar 23:30'da (Türkiye) açılan talep o haftaya sayılır", () => {
    const [h1, h2] = haftalikTalepSayilari(
      [
        talep({
          acilisZamani: "2026-12-13T23:30:00+03:00",
          acilisGunu: "2026-12-13",
        }),
      ],
      "2026-12-07",
      "2026-12-20",
    );
    expect(h1).toMatchObject({ baslangic: "2026-12-07", gelen: 1 });
    expect(h2).toMatchObject({ baslangic: "2026-12-14", gelen: 0 });
  });

  it("1. haftada gelip 2. haftada yanıtlanan talep 1. haftanın yanıtlandı sayısında; yanıtlanana kadar bekliyor", () => {
    const once = haftalikTalepSayilari([talep()], "2026-12-07", "2026-12-20");
    expect(once[0]).toMatchObject({ yanitlanan: 0, bekleyen: 1 });

    const sonra = haftalikTalepSayilari(
      [
        talep({
          ilkYanitZamani: "2026-12-15T09:00:00+03:00",
          yanitDurumu: "yanitlandi",
          yanitSuresiMs: 7 * 24 * SAAT - SAAT,
        }),
      ],
      "2026-12-07",
      "2026-12-20",
    );
    expect(sonra[0]).toMatchObject({ yanitlanan: 1, bekleyen: 0 });
    expect(sonra[1]).toMatchObject({ gelen: 0, yanitlanan: 0 });
  });

  it("talebi olmayan hafta 0 ile gelir; önceki haftaların talepleri düşmez", () => {
    const h = haftalikTalepSayilari([talep()], "2026-12-07", "2026-12-27");
    expect(h.map((x) => x.gelen)).toEqual([1, 0, 0]);
  });
});

describe("talepGorunumu", () => {
  const GIRDI = {
    talepler: [
      yanitli(1),
      talep({ tur: "suggestion", turGrubu: "oneri" as const }),
      talep({
        acilisZamani: "2026-12-15T10:00:00+03:00",
        acilisGunu: "2026-12-15",
      }),
    ],
    programBaslangici: "2026-12-07",
    bugun: "2026-12-16",
  };

  it("varsayılanda Öneri ve Destek birlikte; ayrı seçilince o gruba göre", () => {
    expect(
      talepGorunumu(GIRDI, null, { tur: "tum-program" }).toplam.gelen,
    ).toBe(3);
    expect(
      talepGorunumu(GIRDI, "oneri", { tur: "tum-program" }).toplam.gelen,
    ).toBe(1);
    expect(
      talepGorunumu(GIRDI, "destek", { tur: "tum-program" }).toplam.gelen,
    ).toBe(2);
  });

  it("haftalık tablo en yeni üstte; grafik seçilen aralığa göre değişir", () => {
    const tum = talepGorunumu(GIRDI, null, { tur: "tum-program" });
    expect(tum.haftalar.map((h) => h.baslangic)).toEqual([
      "2026-12-14",
      "2026-12-07",
    ]);
    expect(tum.grafik.map((h) => h.baslangic)).toEqual([
      "2026-12-07",
      "2026-12-14",
    ]);

    const aralik = talepGorunumu(GIRDI, null, {
      tur: "aralik",
      baslangic: "2026-12-15",
      bitis: "2026-12-16",
    });
    expect(aralik.grafik.map((h) => h.baslangic)).toEqual(["2026-12-14"]);
    // Aralık yalnızca grafiği değiştirir; toplam programın başından bu yana.
    expect(aralik.toplam.gelen).toBe(3);
  });

  it("çıktıda talep içeriği ya da talep sahibi yok, yalnızca sayı ve süre", () => {
    const g = talepGorunumu(GIRDI, null, { tur: "tum-program" });
    expect(Object.keys(g.toplam).sort()).toEqual([
      "bekleyen",
      "gelen",
      "ortalamaYanitMs",
      "yanitlanan",
    ]);
    expect(Object.keys(g.haftalar[0]).sort()).toEqual([
      "baslangic",
      "bekleyen",
      "bitis",
      "gelen",
      "ortalamaYanitMs",
      "yanitlanan",
    ]);
  });
});

describe("talepTuruSecimi", () => {
  it("yalnızca oneri ve destek geçerli; yoksa ikisi birlikte (null)", () => {
    expect(talepTuruSecimi("oneri")).toBe("oneri");
    expect(talepTuruSecimi(["destek"])).toBe("destek");
    expect(talepTuruSecimi("diger")).toBeNull();
    expect(talepTuruSecimi(undefined)).toBeNull();
  });
});
