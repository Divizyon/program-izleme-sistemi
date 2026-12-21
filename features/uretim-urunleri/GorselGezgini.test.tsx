import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { GorselGezgini } from "./GorselGezgini";

const UC = [
  "https://d.example/kapak",
  "https://d.example/g1",
  "https://d.example/g2",
];
const render = (gorseller: string[], oklar = true) =>
  renderToStaticMarkup(
    <GorselGezgini ad="Divizyon Asistan" gorseller={gorseller} oklar={oklar} />,
  );

describe("GorselGezgini (E4-T09)", () => {
  it("görsel yoksa yerinde ürün adı yazar, düğme ve nokta yoktur", () => {
    const html = render([]);
    expect(html).toContain("Divizyon Asistan");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<button");
  });

  it("görseller şeritte sırayla; ilki kapak ve görünen, noktalar sırayı gösterir", () => {
    const html = render(UC);
    expect(html.indexOf("kapak")).toBeLessThan(html.indexOf("g1"));
    expect(html.match(/aria-hidden="false"/g)).toHaveLength(1);
    expect(html.match(/aria-label="\d\. görsel"/g)).toHaveLength(3);
    expect(html).toMatch(/aria-label="1\. görsel" aria-current="true"/);
    expect(html).toMatch(/>1(<!-- -->)? \/ (<!-- -->)?3</);
    expect(html).toContain("Önceki görsel");
    expect(html).toContain("Sonraki görsel");
  });

  it("oklar kapalıyken geçiş yalnızca noktalarla", () => {
    const html = render(UC, false);
    expect(html).not.toContain("Önceki görsel");
    expect(html).toContain('aria-label="2. görsel"');
  });

  it("tek görselde geçiş düğmesi göstermez", () => {
    const html = render(["https://d.example/kapak"]);
    expect(html).toContain("<img");
    expect(html).not.toContain("<button");
  });
});
