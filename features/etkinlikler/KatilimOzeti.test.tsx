import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { OzetEtkinligi } from "@/lib/etkinlik-katilim-ozeti";

import { KatilimOzeti } from "./KatilimOzeti";

const etkinlik = (ek: Partial<OzetEtkinligi>): OzetEtkinligi => ({
  id: "1",
  gerceklesti: true,
  kesinlesti: true,
  sprint: false,
  katilan: 0,
  kayit: null,
  ...ek,
});

const metin = (html: string) => html.replace(/<[^>]+>/g, " ");

describe("KatilimOzeti (E10-T05)", () => {
  it("toplamlar ve ekip kırılımı; ekibi bilinmeyen en sonda", () => {
    const html = metin(
      renderToStaticMarkup(
        <KatilimOzeti
          etkinlikler={[
            etkinlik({
              id: "1",
              sprint: true,
              katilan: 3,
              katilanEkipleri: ["2", "1", null],
            }),
            etkinlik({ id: "2", katilan: 5, kayit: 20 }),
          ]}
          ekipAdlari={{ "1": "Arı", "2": "Zeytin" }}
        />,
      ),
    );
    expect(html).toContain("Toplam katılan");
    expect(html).toMatch(/Toplam katılan\s+8/);
    expect(html).toMatch(/Genel katılım oranı\s+%25,0/);
    expect(html.indexOf("Arı")).toBeLessThan(html.indexOf("Zeytin"));
    expect(html.indexOf("Zeytin")).toBeLessThan(
      html.indexOf("Ekip bilgisi yok"),
    );
    expect(html).toMatch(/Toplam\s+3/);
  });

  it("sprint etkinliği yoksa bunu yazar", () => {
    const html = renderToStaticMarkup(
      <KatilimOzeti
        etkinlikler={[etkinlik({ katilan: 2, kayit: 4 })]}
        ekipAdlari={{}}
      />,
    );
    expect(html).toContain("Bu dönemde sprint etkinliği yok");
  });

  it("gerçekleşen etkinlik yoksa sayı yerine bunu yazar", () => {
    const html = renderToStaticMarkup(
      <KatilimOzeti
        etkinlikler={[etkinlik({ gerceklesti: false, katilan: null })]}
        ekipAdlari={{}}
      />,
    );
    expect(html).toContain("Bu dönemde gerçekleşen etkinlik yok");
    expect(html).not.toContain("Toplam katılan");
  });
});
