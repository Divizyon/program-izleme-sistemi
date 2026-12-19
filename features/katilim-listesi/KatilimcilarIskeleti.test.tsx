import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AGAC_KUTUSU_EN_AZ_YUKSEKLIK } from "./agac-yerlesimi";
import { KatilimcilarIskeleti } from "./KatilimcilarIskeleti";

describe("Katılımcılar iskeleti (196)", () => {
  const html = renderToStaticMarkup(<KatilimcilarIskeleti />);

  it("ağaç kutusu gerçek ekranla aynı en az yükseklikte ve aynı sınıflarda (yüklenince zıplamaz)", () => {
    expect(html).toContain(`min-height:${AGAC_KUTUSU_EN_AZ_YUKSEKLIK}px`);
    expect(html).toContain("relative overflow-hidden p-0!");
  });

  it("başlık ve filtre çubukları gerçek konumlarında; merkez daire ve dört squad çubuğu var", () => {
    expect(html).toContain("absolute top-3.5 left-4");
    expect(html).toContain("absolute top-11.5 left-4");
    expect(html).toContain("katilimcilar-daire");
    // Squad çubukları tuvaldeki yerde (EKIP_X, 236x76), daire solda (MERKEZ_X).
    expect(
      html.match(/left:244px;top:\d+(\.\d+)?px;width:236px;height:76px/g),
    ).toHaveLength(4);
    expect(html).toContain("left:64px;top:322px;width:96px;height:96px");
    // Gerçek sayfadaki boş başlık (<header>) ile aynı gap.
    expect(html).toContain("<header></header>");
  });

  it("trend kartı gerçek kartla aynı iç boşlukta; beş hafta satırı", () => {
    expect(html).toContain("px-5.5 pt-4.5 pb-5");
    expect(html.match(/h-14 w-full/g)).toHaveLength(5);
    expect(html).toContain("h-77.5");
  });

  it("kayıtlı boyutu uygulayan betik ve işaretler var", () => {
    expect(html).toContain("data-iskelet-agac");
    expect(html).toContain("data-iskelet-trend");
    expect(html).toContain("pizle:katilimcilar:iskelet");
  });

  it("yazı içermez; ekran okuyucuya yalnız 'Yükleniyor'", () => {
    const yazi = html
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<[^>]*>/g, "|")
      .split("|")
      .map((t) => t.trim())
      .filter(Boolean);
    expect(yazi).toEqual(["Yükleniyor…"]);
  });
});
