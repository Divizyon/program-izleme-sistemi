import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ILERLEMEYEN_METINLERI } from "./ilerlemeyen-yetkinlikler";
import { IlerlemeyenYetkinlikler } from "./IlerlemeyenYetkinlikler";

describe("IlerlemeyenYetkinlikler", () => {
  it("işaretlenen yetkinlik yoksa bunu açıkça yazar", () => {
    const html = renderToStaticMarkup(
      <IlerlemeyenYetkinlikler
        girdi={{ donemler: ["d1"], isaretler: [], kirilim: [] }}
      />,
    );
    expect(html).toContain(ILERLEMEYEN_METINLERI.hicYok);
  });

  it("başta özet sayıları ve program listesini gösterir", () => {
    const html = renderToStaticMarkup(
      <IlerlemeyenYetkinlikler
        girdi={{
          donemler: ["d1", "d2"],
          isaretler: [
            {
              donem: "d2",
              yetkinlikId: "iletisim",
              yetkinlikAdi: "İletişim",
              duzey: "program",
              ekipId: null,
              ekipAdi: null,
              katilimciId: null,
              katilimciAdi: null,
              tur: "geriledi",
              kaynak: "iki_donem",
              esik: 0.2,
              varsayilanEsik: true,
              degisim: -0.3,
            },
          ],
          kirilim: [],
        }}
      />,
    );
    expect(html).toContain("Geriledi · yetkinlik");
    expect(html).toContain("İletişim");
    expect(html).toContain("Yalnızca son dönem");
    expect(html).toContain("varsayılan eşik");
  });
});
