import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DurumEtiketiRozeti } from "./DurumEtiketi";

const render = (durum: Parameters<typeof DurumEtiketiRozeti>[0]["durum"]) =>
  renderToStaticMarkup(<DurumEtiketiRozeti durum={durum} />);

describe("DurumEtiketiRozeti", () => {
  it("metni, ikonu ve durum token'ını birlikte gösterir", () => {
    const kritik = render("kritik");
    expect(kritik).toContain("Kritik");
    expect(kritik).toContain("▼");
    expect(kritik).toContain("text-destructive");

    expect(render("sinirda")).toContain("Sınırda");
    expect(render("sinirda")).toContain("text-warning");
    expect(render("normal")).toContain("Normal");
    expect(render("normal")).toContain("text-success");
  });

  it("ikon ekran okuyucudan gizli; anlamı metin taşır", () => {
    expect(render("normal")).toContain('aria-hidden="true"');
  });

  it("durum yoksa — yazar, etiket göstermez", () => {
    const html = render(null);
    expect(html).toContain("—");
    for (const metin of ["Kritik", "Sınırda", "Normal"]) {
      expect(html).not.toContain(metin);
    }
  });
});
