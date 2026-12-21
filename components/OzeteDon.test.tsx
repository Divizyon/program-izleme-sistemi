import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { guvenliGeriAdresi } from "@/lib/geri-adresi";

import { OzeteDon } from "./OzeteDon";

describe("OzeteDon (E8-T10)", () => {
  it("geçerli adreste 'Özete dön' bağlantısı çizer", () => {
    const html = renderToStaticMarkup(<OzeteDon adres="/ozet" />);
    expect(html).toContain('href="/ozet"');
    expect(html).toContain("Özete dön");
  });

  it("adres yoksa ya da geçersizse hiçbir şey çizmez", () => {
    expect(renderToStaticMarkup(<OzeteDon adres={null} />)).toBe("");
    for (const ham of [undefined, "https://kotu.example", "//kotu.example"]) {
      expect(
        renderToStaticMarkup(<OzeteDon adres={guvenliGeriAdresi(ham)} />),
      ).toBe("");
    }
  });
});
