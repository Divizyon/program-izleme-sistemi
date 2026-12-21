import { describe, expect, it } from "vitest";

import { SAYFA_BOYU, sayfaliOku } from "./sayfali-oku";

/** Toplam satır sayısı verilen sahte kaynak; istenen aralıkları kaydeder. */
function kaynak(toplam: number, hataSayfasi?: number) {
  const istekler: [number, number][] = [];
  const getir = async (bas: number, son: number) => {
    istekler.push([bas, son]);
    if (hataSayfasi !== undefined && istekler.length === hataSayfasi) {
      return { data: null, error: { code: "XX000" } };
    }
    const satirlar = [];
    for (let i = bas; i <= son && i < toplam; i++) satirlar.push(i);
    return { data: satirlar, error: null };
  };
  return { getir, istekler };
}

describe("sayfaliOku", () => {
  it("PostgREST sınırını aşan veriyi kesmeden okur (2500 satır, 3 sayfa)", async () => {
    const { getir, istekler } = kaynak(2500);
    const sonuc = await sayfaliOku(getir);
    expect(sonuc.hata).toBeNull();
    expect(sonuc.satirlar).toHaveLength(2500);
    expect(sonuc.satirlar?.[2499]).toBe(2499);
    expect(istekler).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it("tam sayfa katında bir boş sayfa daha ister ve durur", async () => {
    const { getir, istekler } = kaynak(2 * SAYFA_BOYU);
    const sonuc = await sayfaliOku(getir);
    expect(sonuc.satirlar).toHaveLength(2000);
    expect(istekler).toHaveLength(3);
  });

  it("veri yoksa tek istek ve boş liste", async () => {
    const { getir, istekler } = kaynak(0);
    expect(await sayfaliOku(getir)).toEqual({ satirlar: [], hata: null });
    expect(istekler).toHaveLength(1);
  });

  it("bir sayfada hata olursa durur ve hatayı döndürür, yarım veri dönmez", async () => {
    const { getir, istekler } = kaynak(2500, 2);
    expect(await sayfaliOku(getir)).toEqual({
      satirlar: null,
      hata: { code: "XX000" },
    });
    expect(istekler).toHaveLength(2);
  });

  it("sayfa boyu verilebilir; geçersiz boy hata verir", async () => {
    const { getir } = kaynak(5);
    expect((await sayfaliOku(getir, 2)).satirlar).toEqual([0, 1, 2, 3, 4]);
    await expect(sayfaliOku(getir, 0)).rejects.toThrow(RangeError);
  });
});
