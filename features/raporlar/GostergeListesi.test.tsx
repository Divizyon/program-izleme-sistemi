import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AYLIK_GOSTERGELER, gostergeListesi } from "./gostergeler";
import { GostergeListesi } from "./GostergeListesi";

const eylem = async () => {};

describe("GostergeListesi · E9-T02", () => {
  const gruplar = gostergeListesi(AYLIK_GOSTERGELER, {
    devam_orani: { durum: "var", deger: "%80,0" },
  });
  const html = renderToStaticMarkup(
    <GostergeListesi gruplar={gruplar} eylem={eylem} />,
  );

  it("grup adı, gösterge adı, değer ve birim görünüyor", () => {
    expect(html).toContain("<legend");
    expect(html).toContain("Katılım");
    expect(html).toContain("Devam oranı");
    expect(html).toContain("%80,0");
    expect(html).toContain("Birim: %");
  });

  it("ay seçilince bütün kutular seçili geliyor; Dışarı al etkin", () => {
    const kutu = html.match(/<input type="checkbox"[^>]*>/)?.[0] ?? "";
    expect(kutu).toContain('name="gosterge"');
    expect(kutu).toContain('value="devam_orani"');
    expect(kutu).toContain('checked=""');
    expect(html).not.toMatch(/<button type="submit"[^>]* disabled=""/);
    expect(html).not.toContain("En az bir gösterge seçin");
    expect(html).toContain("Tümünü seç");
    expect(html).toContain("Tümünü kaldır");
  });

  it("listede gösterge yoksa Dışarı al pasif ve uyarı yazıyor", () => {
    const bos = renderToStaticMarkup(
      <GostergeListesi gruplar={[]} eylem={eylem} />,
    );
    expect(bos).toMatch(/<button type="submit"[^>]* disabled=""/);
    expect(bos).toContain("En az bir gösterge seçin");
  });
});
