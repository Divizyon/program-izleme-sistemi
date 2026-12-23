import { describe, expect, it } from "vitest";

import {
  gerideMi,
  gorunenHafta,
  haftalikArtis,
  iterasyonAdi,
  squadIlerlemesi,
  varsayilanHafta,
  yuzde,
} from "./sprint-squad-ilerlemesi";

const haftalar = [
  { id: 2, ad: "Sprint 2", baslangic: "2026-11-23", bitis: "2026-11-29" },
  { id: 3, ad: "Sprint 3", baslangic: "2026-11-30", bitis: "2026-12-06" },
];
const squadlar = [
  { id: 1, ad: "Günlük", appId: "gunluk" },
  { id: 2, ad: "360", appId: "degerlendirme" },
];
const k = (
  ekip: string | null,
  sprintId: number,
  tamamlandi: boolean,
  bitisGunu: string | null,
) => ({ ekip, sprintId, tamamlandi, bitisGunu });

describe("squadIlerlemesi", () => {
  const [g, d] = squadIlerlemesi(haftalar, squadlar, [
    k("gunluk", 2, true, "2026-11-28"), // hafta 1'de biter
    k("gunluk", 2, true, "2026-12-03"), // hafta 2'de biter
    k("gunluk", 3, true, "2026-12-10"), // sonradan
    k("gunluk", 3, false, null), // açık
    k("gunluk", 3, true, null), // zamanı bilinmiyor
    k("gunluk", 99, true, "2026-11-25"), // program dışı sprint: sayılmaz
    k("degerlendirme", 3, false, null),
  ]);

  it("plan ve tamamlanan birikimli, program dışı sprint girmez", () => {
    expect(g.toplam).toBe(5);
    expect(g.plan).toEqual([2, 5]);
    expect(g.tamamlanan).toEqual([1, 2]);
  });

  it("sprint sonu, sonradan, açık; zamanı bilinmeyen yalnız toplamda", () => {
    expect(g).toMatchObject({
      tamamlananToplam: 4,
      sprintSonu: 2,
      sonradan: 1,
      acik: 1,
    });
  });

  it("tamamlanmamış squad 0 tamamlanan", () => {
    expect(d).toMatchObject({ toplam: 1, plan: [0, 1], tamamlanan: [0, 0] });
  });

  it("geride: %90 altı; planı 0 olan geride değil", () => {
    expect(gerideMi(g, 0)).toBe(true); // 1 < 2 × 0,9
    expect(gerideMi(d, 0)).toBe(false);
    expect(gerideMi(d, 1)).toBe(true);
  });

  it("hafta sayısı: kartı olan son sprint + 1; kartı yoksa bütün haftalar", () => {
    expect(g.haftaSayisi).toBe(2);
    expect(d.haftaSayisi).toBe(2);
    const [kisa, bos] = squadIlerlemesi(haftalar, squadlar, [
      k("gunluk", 2, false, null),
    ]);
    expect(kisa.haftaSayisi).toBe(1);
    expect(bos.haftaSayisi).toBe(2);
  });

  it("gelinen haftaya kadar gösterilir, sonraki hafta başlayınca eklenir", () => {
    const uzun = { ...g, haftaSayisi: 12 };
    expect(gorunenHafta(uzun, 0)).toBe(1);
    expect(gorunenHafta(uzun, 4)).toBe(5);
    expect(gorunenHafta(uzun, 5)).toBe(6);
    expect(gorunenHafta(uzun, 11)).toBe(12);
    expect(gorunenHafta({ ...g, haftaSayisi: 3 }, 5)).toBe(3);
  });

  it("haftalık artış", () => {
    expect(haftalikArtis(g.plan, 0)).toBe(2);
    expect(haftalikArtis(g.plan, 1)).toBe(3);
  });
});

describe("varsayilanHafta ve yuzde", () => {
  it("bugünü içeren sprint, yoksa başlamış son sprint", () => {
    expect(varsayilanHafta(haftalar, "2026-12-01")).toBe(1);
    expect(varsayilanHafta(haftalar, "2026-12-20")).toBe(1);
    expect(varsayilanHafta(haftalar, "2026-11-01")).toBe(0);
  });
  it("payda 0 ise null", () => {
    expect(yuzde(1, 0)).toBeNull();
    expect(yuzde(2, 3)).toBe(67);
  });
});

describe("iterasyonAdi", () => {
  it("Sprint N adını İterasyon N yapar, başka ada dokunmaz", () => {
    expect(iterasyonAdi("Sprint 1")).toBe("İterasyon 1");
    expect(iterasyonAdi("Sprint 12")).toBe("İterasyon 12");
    expect(iterasyonAdi("Hazırlık")).toBe("Hazırlık");
  });
});
