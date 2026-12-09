import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ListeGecisi, listeGecisiAdresi } from "./ListeGecisi";

describe("listeGecisiAdresi (T-57.1)", () => {
  it("program, ekip ve sprint filtrelerini korur", () => {
    expect(
      listeGecisiAdresi("bekleyen", {
        programId: 2,
        ekip: "izleme",
        sprintId: 10,
      }),
    ).toBe("/program/bekleyen?program=2&ekip=izleme&sprint=10");

    expect(
      listeGecisiAdresi("tamamlanan", {
        programId: 2,
        ekip: "izleme",
        sprintId: 10,
      }),
    ).toBe("/program/tamamlanan?program=2&ekip=izleme&sprint=10");
  });

  it("seçili olmayan parametreleri sorguya eklemez", () => {
    expect(
      listeGecisiAdresi("bekleyen", {
        programId: 2,
        ekip: "gunluk",
        sprintId: null,
      }),
    ).toBe("/program/bekleyen?program=2&ekip=gunluk");

    expect(
      listeGecisiAdresi("tamamlanan", {
        programId: null,
        ekip: undefined,
        sprintId: null,
      }),
    ).toBe("/program/tamamlanan");
  });
});

describe("ListeGecisi", () => {
  it("tamamlanan sekmesi aktifken aria-current ve vurgulu token yalnızca tamamlanan sekmesinde olur", () => {
    const html = renderToStaticMarkup(
      <ListeGecisi
        aktif="tamamlanan"
        programId={1}
        ekip="izleme"
        sprintId={10}
      />,
    );

    expect(html).toContain('aria-label="İş listesi geçişi"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const aktifBaglanti = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(aktifBaglanti).toContain(
      'href="/program/tamamlanan?program=1&amp;ekip=izleme&amp;sprint=10"',
    );
    expect(aktifBaglanti).toContain("bg-nav-active");
    expect(html).toContain(
      'href="/program/bekleyen?program=1&amp;ekip=izleme&amp;sprint=10"',
    );
  });

  it("bekleyen sekmesi aktifken aria-current yalnızca bekleyen sekmesinde olur", () => {
    const html = renderToStaticMarkup(
      <ListeGecisi
        aktif="bekleyen"
        programId={1}
        ekip="gunluk"
        sprintId={null}
      />,
    );

    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const aktifBaglanti = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(aktifBaglanti).toContain(
      'href="/program/bekleyen?program=1&amp;ekip=gunluk"',
    );
    expect(html).toContain(
      'href="/program/tamamlanan?program=1&amp;ekip=gunluk"',
    );
  });
});
