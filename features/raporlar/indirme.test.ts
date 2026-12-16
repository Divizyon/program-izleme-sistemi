import { describe, expect, it } from "vitest";

import {
  DOSYA_OLUSTURULAMADI,
  dosyaBicimiMi,
  hataMesaji,
  indirilenDosyaAdi,
} from "./indirme";

describe("indirme (E9-T05)", () => {
  it("yalnız xlsx ve pdf biçim sayılır", () => {
    expect(dosyaBicimiMi("xlsx")).toBe(true);
    expect(dosyaBicimiMi("pdf")).toBe(true);
    expect(dosyaBicimiMi("")).toBe(false);
    expect(dosyaBicimiMi("csv")).toBe(false);
  });

  it("dosya adı başlıktan; güvenli değilse yedek", () => {
    expect(
      indirilenDosyaAdi(
        'attachment; filename="aylik-gosterge-raporu-2026-12.xlsx"',
        "rapor.xlsx",
      ),
    ).toBe("aylik-gosterge-raporu-2026-12.xlsx");
    expect(indirilenDosyaAdi(null, "rapor.pdf")).toBe("rapor.pdf");
    expect(
      indirilenDosyaAdi('attachment; filename="../x.pdf"', "rapor.pdf"),
    ).toBe("rapor.pdf");
  });

  it("hata mesajı cevaptan; yoksa genel mesaj", () => {
    expect(hataMesaji({ mesaj: "403 Yetkisiz Erişim" })).toBe(
      "403 Yetkisiz Erişim",
    );
    expect(hataMesaji(null)).toBe(DOSYA_OLUSTURULAMADI);
    expect(hataMesaji({ mesaj: " " })).toBe(DOSYA_OLUSTURULAMADI);
  });
});
