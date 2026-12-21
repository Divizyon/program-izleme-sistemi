import { describe, expect, it } from "vitest";

import type { MarketplaceUrunu } from "@/lib/marketplace-urunleri";

import { sprintCiktisi } from "./sprint-ciktisi";
import type { SprintBilgisi } from "./urunler";

const S1: SprintBilgisi = {
  id: "1",
  ad: "Sprint 1",
  baslangic: "2026-11-24",
  bitis: "2026-12-07",
};
const S2: SprintBilgisi = {
  id: "2",
  ad: "Sprint 2",
  baslangic: "2026-12-08",
  bitis: "2026-12-21",
};
const S3: SprintBilgisi = {
  id: "3",
  ad: "Sprint 3",
  baslangic: "2026-12-22",
  bitis: "2027-01-04",
};

let sayac = 0;
function urun(parca: Partial<MarketplaceUrunu> = {}): MarketplaceUrunu {
  sayac += 1;
  return {
    id: `u${sayac}`,
    ad: `Ürün ${sayac}`,
    olgunluk: "live",
    kaynak: "sprint_case",
    sprintId: 1,
    sprintEslesme: "eslesti",
    uyeler: [],
    uyeKimlikleri: [],
    ilkYayinTarihi: null,
    durum: "published",
    urunYolu: null,
    baglanti: null,
    gecmisDonem: false,
    guncellemeTarihi: "2026-12-10T10:00:00Z",
    kategori: null,
    platformlar: [],
    teknolojiler: [],
    gorselAnahtarlari: [],
    ...parca,
  };
}

describe("sprintCiktisi", () => {
  it("sprint başına yayımlanmış ve arşivlenmiş ürünleri ayrı sayar", () => {
    const satirlar = sprintCiktisi(
      [
        urun({ sprintId: 1, durum: "published" }),
        urun({ sprintId: 1, durum: "published" }),
        urun({ sprintId: 1, durum: "archived" }),
        urun({ sprintId: 2, durum: "archived" }),
      ],
      [S1, S2],
    );
    expect(
      satirlar.map((s) => [s.sprintId, s.yayimlanmis, s.arsivlenmis]),
    ).toEqual([
      ["1", 2, 1],
      ["2", 0, 1],
    ]);
  });

  it("ürünü olmayan sprint de listelenir, sayıları 0'dır", () => {
    const satirlar = sprintCiktisi([urun({ sprintId: 1 })], [S1, S2, S3]);
    expect(satirlar.map((s) => s.sprintId)).toEqual(["1", "2", "3"]);
    expect(satirlar[2]).toMatchObject({
      yayimlanmis: 0,
      arsivlenmis: 0,
      urunler: [],
    });
  });

  it("sprintler başlangıç gününe göre sıralanır", () => {
    const satirlar = sprintCiktisi([], [S3, S1, S2]);
    expect(satirlar.map((s) => s.sprintId)).toEqual(["1", "2", "3"]);
  });

  it("sprinti ortak listede olmayan ürün 'Sprint bilinmiyor' grubuna girer", () => {
    const satirlar = sprintCiktisi(
      [
        urun({ sprintId: null, sprintEslesme: "eslesmedi" }),
        urun({ sprintId: 99, sprintEslesme: "eslesmedi" }),
      ],
      [S1],
    );
    const son = satirlar.at(-1);
    expect(son).toMatchObject({
      sprintId: null,
      etiket: "Sprint bilinmiyor",
      yayimlanmis: 2,
    });
    expect(satirlar[0]?.yayimlanmis).toBe(0);
  });

  it("eşleşti denip sprint listesinde bulunmayan ürün de 'Sprint bilinmiyor'a girer", () => {
    const satirlar = sprintCiktisi(
      [urun({ sprintId: 7, sprintEslesme: "eslesti" })],
      [S1],
    );
    expect(satirlar.at(-1)?.sprintId).toBeNull();
  });

  it("'Sprint bilinmiyor' grubu ürün yoksa görünmez", () => {
    const satirlar = sprintCiktisi([urun({ sprintId: 1 })], [S1]);
    expect(satirlar.some((s) => s.sprintId === null)).toBe(false);
  });

  it("kaynağı Sprint case olmayan ürün sprint çıktısına girmez", () => {
    const satirlar = sprintCiktisi(
      [
        urun({ kaynak: "team_project", sprintId: 1 }),
        urun({
          kaynak: "partner_project",
          sprintId: null,
          sprintEslesme: "yok",
        }),
        urun({ kaynak: null, sprintId: 1 }),
      ],
      [S1],
    );
    expect(satirlar).toHaveLength(1);
    expect(satirlar[0]).toMatchObject({ yayimlanmis: 0, arsivlenmis: 0 });
  });

  it("geçmiş dönem ürünü sayılara girmez", () => {
    const satirlar = sprintCiktisi(
      [urun({ sprintId: 1, gecmisDonem: true }), urun({ sprintId: 1 })],
      [S1],
    );
    expect(satirlar[0]).toMatchObject({ yayimlanmis: 1, arsivlenmis: 0 });
    expect(satirlar[0]?.urunler).toHaveLength(1);
  });

  it("sprintin ürünleri ada göre (tr-TR) sıralanır ve durum adı taşır", () => {
    const satirlar = sprintCiktisi(
      [
        urun({ ad: "Zeta", sprintId: 1 }),
        urun({ ad: "Çarşı", sprintId: 1, durum: "archived" }),
        urun({ ad: "Alfa", sprintId: 1 }),
      ],
      [S1],
    );
    expect(satirlar[0]?.urunler.map((u) => [u.ad, u.durumAdi])).toEqual([
      ["Alfa", "Yayımlandı"],
      ["Çarşı", "Arşivlendi"],
      ["Zeta", "Yayımlandı"],
    ]);
  });

  it("sprint listesi boşsa ve ürün yoksa liste boş döner", () => {
    expect(sprintCiktisi([], [])).toEqual([]);
  });

  it("ürüne kişi verisi taşınmaz", () => {
    const satirlar = sprintCiktisi(
      [
        urun({
          sprintId: 1,
          uyeler: [{ kaynakKimlik: "x", katilimciId: "k", eslesti: true }],
          uyeKimlikleri: ["k"],
        }),
      ],
      [S1],
    );
    expect(JSON.stringify(satirlar)).not.toContain('"k"');
  });

  it("sprint satırının etiketi ad ve tarih aralığıdır", () => {
    const satirlar = sprintCiktisi([], [S2]);
    expect(satirlar[0]?.etiket).toBe("Sprint 2 · 08.12.2026 – 21.12.2026");
  });

  it("başlamamış sprinti ürünü yoksa göstermez, ürünü varsa gösterir", () => {
    const bos = sprintCiktisi([], [S1, S2, S3], "2026-12-17");
    expect(bos.map((s) => s.sprintId)).toEqual(["1", "2"]);
    const dolu = sprintCiktisi(
      [urun({ sprintId: 3 })],
      [S1, S2, S3],
      "2026-12-17",
    );
    expect(dolu.map((s) => s.sprintId)).toEqual(["1", "2", "3"]);
  });
});
