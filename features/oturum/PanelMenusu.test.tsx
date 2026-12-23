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
      ["Direktörlük Özeti", "/"],
      ["Ekip Özeti", "/katilim"],
      ["Katılımcılar", "/katilim/liste"],
      ["Değerlendirme Sonuçları", "/degerlendirme/yazilim/sonuclar"],
      ["Envanter Değerlendirmesi", "/degerlendirme/yeni-medya/envanter"],
      ["Yetkinlik Seviyeleri", "/degerlendirme/animasyon/seviyeler"],
      ["Etkinlikler", "/etkinlikler"],
      ["Program Planı", "/program/plan"],
      ["Program İlerlemesi", "/program/ilerleme"],
      ["Program Sonucu", "/program/kapanis"],
      ["Program Raporu", "/program/rapor"],
      ["Ürünler", "/uretim"],
      ["Raporlar", "/raporlar"],
    ]) {
      expect(html).toContain(`href="${adres}"`);
      expect(html).toContain(ad);
    }
    expect(html).toContain('aria-label="Panel menüsü"');
    // Genel tur bu başlıkları işaretle bulur; işaretsiz adım sessizce atlanır.
    expect(html).toContain('data-tur="Katılımcılar"');
    expect(html).toContain('data-tur="Yazılım Programı"');
  });

  it("yalnız üç programda ok (açılır düğme) var (23 Ara)", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif={null} />,
    );
    expect(html.match(/aria-expanded=/g)).toHaveLength(3);
  });

  it("'yakında' öğeler tıklanmaz; rozetsiz ve soluk değil (195)", () => {
    // Menüde şu an "yakında" öğe yok (Talep ve Destek açıldı, 20 Ara);
    // görünüm elle kurulan bir grupla denenir.
    const html = renderToStaticMarkup(
      <PanelMenusu
        gruplar={[
          ...panelMenusu("direktor"),
          {
            baslik: "Talep ve Destek",
            acilir: false,
            ogeler: [{ ad: "Talep ve Destek", yakinda: true }],
          },
        ]}
        aktif={null}
      />,
    );
    expect(html.match(/aria-disabled="true"/g)).toHaveLength(1);
    expect(html).not.toContain(">yakında<");
    expect(html).not.toContain("opacity-60");
  });

  it("aktif alt başlık aria-current ile işaretlenir; grubu açık ve vurgulu", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu
        gruplar={panelMenusu("direktor")}
        aktif="/program/ilerleme"
      />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const secili = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(secili).toContain('href="/program/ilerleme"');
    const sprint = html.match(
      /<button[^>]*aria-expanded="(true|false)"[^>]*>(?:(?!<\/button>)[\s\S])*>Yazılım Programı<\/span>/,
    );
    expect(sprint?.[1]).toBe("true");
    expect(sprint?.[0]).toContain("bg-menu-secili");
  });

  it("aynı ekranın öğelerinden yalnız adresi seçili olan işaretlenir (23 Ara)", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu
        gruplar={panelMenusu("direktor")}
        aktif="/degerlendirme/animasyon/detay"
      />,
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    const secili = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(secili).toContain('href="/degerlendirme/animasyon/detay"');
    const acik = [...html.matchAll(/aria-expanded="true"/g)];
    expect(acik).toHaveLength(1);
  });

  it("aktif tek satırlık başlık vurgulu ve aria-current taşır", () => {
    const html = renderToStaticMarkup(
      <PanelMenusu gruplar={panelMenusu("direktor")} aktif="/raporlar" />,
    );
    const secili = html.match(/<a [^>]*aria-current="page"[^>]*>/)?.[0];
    expect(secili).toContain('href="/raporlar"');
    expect(secili).toContain("bg-menu-secili");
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

  it("iki renklidir: koyu kısım yazı renginde, vurgu kehribar", () => {
    expect(html).toContain("fill-current");
    expect(html).toContain("fill-canli");
  });

  it("sırayla döner (beş katmanlı); hareketi azaltma açıkken durur", () => {
    const ikonlar = html.match(/<span class="menu-ikonu [^"]*"[^>]*>/g) ?? [];
    expect(ikonlar.length).toBe(panelMenusu("direktor").length);
    for (const ikon of ikonlar) {
      expect(ikon).toContain("motion-safe:animate-donus");
    }
    const siralar = ikonlar.map((i) => i.match(/--sira:\s*(\d+)/)?.[1]);
    expect(siralar).toEqual(ikonlar.map((_, i) => String(i)));
    expect(html.match(/menu-ikonu-katman/g)?.length).toBe(ikonlar.length * 5);
  });

  it("menüdeki her başlığın kendi ikonu var (yedek daire yok)", () => {
    expect(html).not.toContain('<circle cx="12" cy="12" r="8"');
  });
});
