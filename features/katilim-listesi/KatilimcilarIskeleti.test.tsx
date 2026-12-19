import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AGAC_KUTUSU_EN_AZ_YUKSEKLIK } from "./agac-yerlesimi";
import { KatilimcilarIskeleti } from "./KatilimcilarIskeleti";

describe("Katılımcılar iskeleti (196)", () => {
  const html = renderToStaticMarkup(<KatilimcilarIskeleti />);

  it("ağaç kutusu gerçek ekranla aynı en az yükseklikte ve aynı sınıflarda (yüklenince zıplamaz)", () => {
    expect(html).toContain(`min-height:${AGAC_KUTUSU_EN_AZ_YUKSEKLIK}px`);
    expect(html).toContain("relative p-0!");
  });

  it("başlık ve filtre çubukları gerçek konumlarında; merkez daire ve dört squad çubuğu var", () => {
    expect(html).toContain("absolute top-3.5 left-4");
    expect(html).toContain("absolute top-11.5 left-4");
    expect(html).toContain("katilimcilar-daire");
    expect(html.match(/h-19 w-59/g)).toHaveLength(4);
  });

  it("trend kartı gerçek kartla aynı iç boşlukta; beş hafta satırı", () => {
    expect(html).toContain("px-5.5 pt-4.5 pb-5");
    expect(html.match(/h-12 w-full/g)).toHaveLength(5);
  });

  it("yazı içermez; ekran okuyucuya yalnız 'Yükleniyor'", () => {
    const yazi = html
      .replace(/<[^>]*>/g, "|")
      .split("|")
      .map((t) => t.trim())
      .filter(Boolean);
    expect(yazi).toEqual(["Yükleniyor…"]);
  });
});
