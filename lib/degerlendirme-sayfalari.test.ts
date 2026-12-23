import { describe, expect, it } from "vitest";

import {
  DEGERLENDIRME_SAYFALARI,
  degerlendirmeAdresi,
  degerlendirmeAdresiniCoz,
} from "./degerlendirme-sayfalari";
import { GELISIM_PROGRAMLARI } from "./gelisim-programi";

describe("değerlendirme sayfaları (23 Ara)", () => {
  it("PO'nun verdiği adlar, sırasıyla", () => {
    expect(DEGERLENDIRME_SAYFALARI.map((s) => s.ad)).toEqual([
      "Değerlendirme Sonuçları",
      "Envanter Değerlendirmesi",
      "Değerlendirme Detayı",
      "Yetkinlik Seviyeleri",
    ]);
  });

  it("adres programı ve sayfayı taşır; çözülünce aynısı döner", () => {
    expect(degerlendirmeAdresi("yeni_medya", "puanlar")).toBe(
      "/degerlendirme/yeni-medya/envanter",
    );
    for (const { kod: program } of GELISIM_PROGRAMLARI) {
      for (const { kod: sayfa } of DEGERLENDIRME_SAYFALARI) {
        const [, , p, s] = degerlendirmeAdresi(program, sayfa).split("/");
        expect(degerlendirmeAdresiniCoz(p, s)).toEqual({ program, sayfa });
      }
    }
  });

  it("tanınmayan program ya da sayfa null", () => {
    expect(degerlendirmeAdresiniCoz("yeni_medya", "envanter")).toBeNull();
    expect(degerlendirmeAdresiniCoz("yazilim", "genel")).toBeNull();
  });
});
