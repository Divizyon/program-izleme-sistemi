import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CubukGrafik } from "./CubukGrafik";
import { SutunGrafik } from "./SutunGrafik";

describe("CubukGrafik (182)", () => {
  const html = renderToStaticMarkup(
    <CubukGrafik
      ad="Ekip bazında iş"
      seriler={["Tamamlanan", "Bekleyen"]}
      satirlar={[
        { ad: "Ekip A", degerler: [3, 1] },
        { ad: "Ekip B", degerler: [null, null] },
      ]}
      bicim={(d) => `${d} iş`}
      esik={{ deger: 2, ad: "Eşik" }}
    />,
  );

  it("lejantta seri adları, gizli tabloda kesin değerler", () => {
    expect(html).toContain("Tamamlanan");
    expect(html).toContain("Bekleyen");
    expect(html).toContain('<table class="sr-only">');
    expect(html).toContain("<td>3 iş</td>");
  });

  it("olmayan değer 0 değil —", () => {
    expect(html).toContain("<td>—</td>");
    expect(html).not.toContain("<td>0 iş</td>");
  });

  it("üzerine gelince kutuya gidecek değerler satırda", () => {
    expect(html).toContain('data-baslik="Ekip A"');
    expect(html).toContain("Tamamlanan · 3 iş");
  });

  it("eşik lejantta", () => {
    expect(html).toContain("Eşik");
  });

  it("hiç değer yoksa Veri yok", () => {
    const bos = renderToStaticMarkup(
      <CubukGrafik
        ad="x"
        seriler={["A"]}
        satirlar={[{ ad: "A", degerler: [null] }]}
      />,
    );
    expect(bos).toContain("Veri yok");
    expect(bos).not.toContain("<table");
  });

  it("kompakt: değer çubuğun yanında yazar", () => {
    const k = renderToStaticMarkup(
      <CubukGrafik
        ad="x"
        seriler={["Devam"]}
        satirlar={[{ ad: "Kasım 2026", degerler: [60] }]}
        bicim={(d) => `%${d}`}
        ust={100}
        kompakt
      />,
    );
    expect(k).toContain("Kasım 2026");
    expect(k).toContain("%60</span>");
  });
});

describe("SutunGrafik (182)", () => {
  it("değeri olmayan hafta sütun almaz, tabloda —", () => {
    const html = renderToStaticMarkup(
      <SutunGrafik
        ad="Haftalık"
        seriAdi="Katılan"
        sutunlar={[
          { etiket: "07.12", baslik: "07.12 – 13.12", deger: 12 },
          { etiket: "14.12", baslik: "14.12 – 20.12", deger: null },
        ]}
      />,
    );
    expect(html).toContain("<td>12</td>");
    expect(html).toContain("<td>—</td>");
  });

  it("hiç değer yoksa Veri yok", () => {
    const html = renderToStaticMarkup(
      <SutunGrafik
        ad="x"
        seriAdi="Katılan"
        sutunlar={[{ etiket: "a", baslik: "a", deger: null }]}
      />,
    );
    expect(html).toContain("Veri yok");
  });
});
