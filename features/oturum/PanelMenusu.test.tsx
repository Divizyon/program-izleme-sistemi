import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { panelMenusu } from "@/lib/panel-menusu";

import { PanelMenusu } from "./PanelMenusu";

describe("PanelMenusu", () => {
  it("Direktörlük için başlıkları ve ekran bağlantılarını çizer (195)", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif={null} />,
    );
    for (const [ad, adres] of [
      ["Direktörlük Özeti", "/ozet"],
      ["Ekip özeti", "/katilim"],
      ["Katılım", "/katilim/katilimcilar"],
      ["Değerlendirme sonuçları", "/degerlendirme"],
      ["Etkinlikler", "/etkinlikler"],
      ["Sprint Planı", "/program/plan"],
      ["Sprint İlerlemesi", "/program/ilerleme"],
      ["Sprint Sonucu", "/program/kapanis"],
      ["Marketplace ürünleri", "/uretim"],
      ["Raporlar", "/raporlar"],
    ]) {
      expect(html).toContain(`href="${adres}"`);
      expect(html).toContain(ad);
    }
    expect(html).toContain('aria-label="Panel menüsü"');
  });

  it("yalnız dört grupta ok (açılır düğme) var", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif={null} />,
    );
    expect(html.match(/aria-expanded=/g)).toHaveLength(4);
  });

  it("'yakında' öğeler tıklanmaz", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif={null} />,
    );
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(2);
    expect(html.match(/>yakında</g)).toHaveLength(2);
  });

  it("aktif alt başlık aria-current ile işaretlenir; grubu açık ve vurgulu", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu
        gruplar={panelMenusu("direktor")}
        aktif="program_ilerlemesi"
      />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const secili = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(secili).toContain('href="/program/ilerleme"');
    const sprint = html.match(
      /<button[^>]*aria-expanded="(true|false)"[^>]*>(?:(?!<\/button>)[\s\S])*>Sprint<\/span>/,
    );
    expect(sprint?.[1]).toBe("true");
    expect(sprint?.[0]).not.toContain("before:opacity-0");
  });

  it("aktif tek satırlık başlık vurgulu ve aria-current taşır", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif="raporlar" />,
    );
    const secili = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(secili).toContain('href="/raporlar"');
    expect(secili).not.toContain("before:opacity-0");
    expect(html.match(/aria-expanded="true"/g)).toBeNull();
  });

  it("rolü olmayan hesaba hiçbir şey çizilmez", () => {
    expect(
      renderToStaticMarkup(
        <PanelMenusu gruplar={panelMenusu(null)} aktif={null} />,
      ),
    ).toBe("");
  });
});

describe("Menü ikonları (195)", () => {
  const html = renderToStaticMarkup(
    <PanelMenusu gruplar={panelMenusu("direktor")} aktif={null} />,
  );

  it("iki renklidir: ana çizgi yazı renginde, vurgu marka sarısında", () => {
    expect(html).toContain("stroke-brand");
    expect(html).toContain('stroke="currentColor"');
  });

  it("sırayla salınır; hareketi azaltma açıkken durur", () => {
    const ikonlar = html.match(/<svg[^>]*menu-ikonu[^>]*>/g) ?? [];
    expect(ikonlar.length).toBe(panelMenusu("direktor").length);
    for (const ikon of ikonlar) {
      expect(ikon).toContain("motion-safe:animate-salinim");
    }
    const siralar = ikonlar.map((i) => i.match(/--sira:\s*(\d+)/)?.[1]);
    expect(siralar).toEqual(ikonlar.map((_, i) => String(i)));
  });

  it("menüdeki her başlığın kendi ikonu var (yedek daire yok)", () => {
    expect(html).not.toContain('<circle cx="12" cy="12" r="8"');
  });
});
