import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { FiltreKaldir } from "./FiltreKaldir";

describe("FiltreKaldir (T-60.1, AC-60.4)", () => {
  it("ekip ve sprint seçiliyken ikisini ve temizle bağlantısını gösterir", () => {
    const html = renderToStaticMarkup(
      <FiltreKaldir
        sekme="tamamlanan"
        programId={2}
        ekip="izleme"
        ekipAdi="Program İzleme"
        sprintId={10}
        sprintAdi="Sprint 1"
      />,
    );

    expect(html).toContain("Ekip: Program İzleme");
    expect(html).toContain("Sprint: Sprint 1");
    expect(html).toContain(
      'href="/program/tamamlanan?program=2&amp;sprint=10"',
    );
    expect(html).toContain(
      'href="/program/tamamlanan?program=2&amp;ekip=izleme"',
    );
    expect(html).toContain('href="/program/tamamlanan?program=2"');
    expect(html).toContain("Filtreleri temizle");
  });

  it("filtreler etiket olarak görünür; kaldırma düğmesi yalnızca × ve erişilebilir ad taşır", () => {
    const html = renderToStaticMarkup(
      <FiltreKaldir
        sekme="tamamlanan"
        programId={2}
        ekip="izleme"
        ekipAdi="Program İzleme"
        sprintId={10}
        sprintAdi="Sprint 1"
      />,
    );

    expect(html).toContain("Filtreler:");
    expect(html).toContain('aria-label="Ekip filtresini kaldır"');
    expect(html).toContain('aria-label="Sprint filtresini kaldır"');
    expect(html.match(/×/g)).toHaveLength(2);
    expect(html).not.toContain("Kaldır<");
  });

  it("yalnızca ekip seçiliyken sprint kaldırma ve temizle bağlantısı çıkmaz", () => {
    const html = renderToStaticMarkup(
      <FiltreKaldir
        sekme="bekleyen"
        programId={2}
        ekip="gunluk"
        ekipAdi="Günlük"
        sprintId={null}
      />,
    );

    expect(html).toContain("Ekip: Günlük");
    expect(html).not.toContain("Sprint:");
    expect(html).not.toContain("Filtreleri temizle");
  });

  it("ekip adı bilinmiyorsa ekip anahtarını yazar", () => {
    const html = renderToStaticMarkup(
      <FiltreKaldir
        sekme="bekleyen"
        programId={2}
        ekip="yok"
        sprintId={null}
      />,
    );

    expect(html).toContain("Ekip: yok");
  });

  it("filtre seçili değilse hiçbir şey göstermez", () => {
    expect(
      renderToStaticMarkup(
        <FiltreKaldir
          sekme="tamamlanan"
          programId={2}
          ekip={undefined}
          sprintId={null}
        />,
      ),
    ).toBe("");
  });
});
