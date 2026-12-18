import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GorselGezgini } from "./GorselGezgini";

const render = (gorseller: string[]) =>
  renderToStaticMarkup(
    <GorselGezgini ad="Divizyon Asistan" gorseller={gorseller} />,
  );

describe("GorselGezgini (E4-T09)", () => {
  it("görsel yoksa yerinde ürün adı yazar, düğme ve nokta yoktur", () => {
    const html = render([]);
    expect(html).toContain("Divizyon Asistan");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<button");
  });

  it("ilk görsel kapaktır; noktalar görsel sayısı kadar ve ilki seçili", () => {
    const html = render([
      "https://d.example/kapak",
      "https://d.example/g1",
      "https://d.example/g2",
    ]);
    expect(html).toContain("https://d.example/kapak");
    expect(html).not.toContain("https://d.example/g1");
    expect(html.match(/\. görsel"/g)).toHaveLength(4); // 3 nokta + img alt
    expect(html).toMatch(/aria-label="1\. görsel" aria-current="true"/);
    expect(html).toContain("Önceki görsel");
    expect(html).toContain("Sonraki görsel");
  });

  it("tek görselde geçiş düğmesi göstermez", () => {
    const html = render(["https://d.example/kapak"]);
    expect(html).toContain("<img");
    expect(html).not.toContain("<button");
  });
});
