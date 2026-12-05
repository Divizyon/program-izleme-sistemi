import { describe, expect, it } from "vitest";

import { donusAdresi } from "./donus";

describe("donusAdresi", () => {
  it.each(["/", "/katilim/csv-yukleme", "/katilim/katilimcilar/x?hafta=2"])(
    "uygulama içi yolu kabul eder: %s",
    (yol) => {
      expect(donusAdresi(yol)).toBe(yol);
    },
  );

  it.each([
    undefined,
    null,
    "",
    "katilim",
    "https://ornek.com",
    "//ornek.com",
    "/\\ornek.com",
    "/katilim\n",
    "/giris",
    "/giris?sonra=/katilim",
  ])("başka her değeri '/' yapar: %j", (deger) => {
    expect(donusAdresi(deger)).toBe("/");
  });
});
