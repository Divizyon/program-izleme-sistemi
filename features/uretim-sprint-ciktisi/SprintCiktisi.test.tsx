import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SprintCiktisiBolumu } from "./SprintCiktisi";
import type { SprintCiktisiSatiri } from "./sprint-ciktisi";

const render = (satirlar: SprintCiktisiSatiri[]) =>
  renderToStaticMarkup(<SprintCiktisiBolumu satirlar={satirlar} />);

const SATIRLAR: SprintCiktisiSatiri[] = [
  {
    sprintId: "1",
    etiket: "Sprint 1 · 24.11.2026 – 07.12.2026",
    yayimlanmis: 2,
    arsivlenmis: 1,
    urunler: [
      {
        id: "u1",
        ad: "Alfa",
        baglanti: "https://market.example/showcase/alfa",
        durum: "published",
        durumAdi: "Yayımlandı",
      },
      {
        id: "u2",
        ad: "Beta",
        baglanti: null,
        durum: "archived",
        durumAdi: "Arşivlendi",
      },
    ],
  },
  {
    sprintId: "2",
    etiket: "Sprint 2 · 08.12.2026 – 21.12.2026",
    yayimlanmis: 0,
    arsivlenmis: 0,
    urunler: [],
  },
  {
    sprintId: null,
    etiket: "Sprint bilinmiyor",
    yayimlanmis: 1,
    arsivlenmis: 0,
    urunler: [
      {
        id: "u3",
        ad: "Gama",
        baglanti: null,
        durum: "published",
        durumAdi: "Yayımlandı",
      },
    ],
  },
];

describe("SprintCiktisiBolumu", () => {
  it("her sprint için yayımlanmış ve arşivlenmiş sayıyı ayrı yazar", () => {
    const html = render(SATIRLAR);
    expect(html).toContain("Sprint bazında ürün çıktısı");
    expect(html).toContain("Yayımlanmış: 2");
    expect(html).toContain("Arşivlenmiş: 1");
    expect(html).toContain("Yayımlanmış: 0");
  });

  it("ürünü olan sprintte ürünler açılır listededir, bağlantısı varsa bağlantı olur", () => {
    const html = render(SATIRLAR);
    expect(html).toContain("<details>");
    expect(html).toContain('href="https://market.example/showcase/alfa"');
    expect(html).toContain("Beta");
    expect(html).toContain("Arşivlendi");
  });

  it("ürünü olmayan sprint açılır liste olmadan 0 sayılarıyla görünür", () => {
    const html = render([SATIRLAR[1]!]);
    expect(html).toContain("Sprint 2");
    expect(html).toContain("Yayımlanmış: 0");
    expect(html).not.toContain("<details>");
  });

  it("'Sprint bilinmiyor' grubu görünür", () => {
    expect(render(SATIRLAR)).toContain("Sprint bilinmiyor");
  });

  it("sprint yoksa boş durum yazar", () => {
    expect(render([])).toContain("Henüz sprint yok");
  });
});
