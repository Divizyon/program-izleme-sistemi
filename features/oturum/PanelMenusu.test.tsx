import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { panelMenusu } from "@/lib/panel-menusu";

import { PanelMenusu } from "./PanelMenusu";

describe("PanelMenusu", () => {
  it("Direktörlük için grupları ve ekran bağlantılarını çizer", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif={null} />,
    );
    for (const [ad, adres] of [
      ["Ekip özeti", "/katilim"],
      ["Katılımcılar", "/katilim/katilimcilar"],
      ["Ekipler", "/program"],
      ["Değerlendirme sonuçları", "/degerlendirme"],
      ["Eşleşmeyen kayıtlar", "/eslesmeyen-kayitlar"],
    ]) {
      expect(html).toContain(`href="${adres}"`);
      expect(html).toContain(ad);
    }
    expect(html).toContain('aria-label="Panel menüsü"');
  });

  it("aktif öğe aria-current ile işaretlenir, yalnızca bir tane", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif="ekip_listesi" />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const secili = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(secili).toContain('href="/program"');
  });

  it("rolü olmayan hesaba hiçbir şey çizilmez", () => {
    expect(
      renderToStaticMarkup(
        <PanelMenusu gruplar={panelMenusu(null)} aktif={null} />,
      ),
    ).toBe("");
  });
});
