import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TamamlananIslerTablosu } from "./TamamlananIslerTablosu";

describe("TamamlananIslerTablosu", () => {
  it("US kimliği, başlık ve son CLOSED tarihini sırasıyla gösterir; kişi kolonu içermez", () => {
    const html = renderToStaticMarkup(
      <TamamlananIslerTablosu
        isler={[
          {
            id: "US-20",
            baslik: "Marketplace okuma katmanı",
            kapanisZamani: "2026-12-08T15:00:00Z",
            kapanisTarihiMetni: "8 Aralık 2026",
          },
          {
            id: "US-10",
            baslik: "Plan karşılama oranı",
            kapanisZamani: "2026-12-05T10:00:00Z",
            kapanisTarihiMetni: "5 Aralık 2026",
          },
        ]}
      />,
    );

    expect(html).toContain("Kimlik");
    expect(html).toContain("Başlık");
    expect(html).toContain("Kapanış tarihi");
    expect(html).not.toContain("Sorumlu");
    expect(html).not.toContain("Atanan");
    expect(html).toContain("US-20");
    expect(html).toContain("Marketplace okuma katmanı");
    expect(html).toContain("8 Aralık 2026");
    expect(html.indexOf("US-20")).toBeLessThan(html.indexOf("US-10"));
    // detayAdresi yoksa başlık bağlantı değil; yalnız "ClickUp'ta aç" var (T-58.1).
    expect(html).not.toContain('href="/program/kart/');
  });

  it("detayAdresi verilince başlık kart detayına bağlantı olur (T-54.2)", () => {
    const html = renderToStaticMarkup(
      <TamamlananIslerTablosu
        isler={[
          {
            id: "US-20",
            baslik: "Marketplace okuma katmanı",
            kapanisZamani: null,
            kapanisTarihiMetni: "Kapanış tarihi yok",
          },
        ]}
        detayAdresi={(id) => `/program/kart/${id}?liste=tamamlanan&ara=US`}
      />,
    );

    expect(html).toContain(
      'href="/program/kart/US-20?liste=tamamlanan&amp;ara=US"',
    );
    expect(html).toContain(">Marketplace okuma katmanı</a>");
  });

  it('"ClickUp\'ta aç" kartı yeni sekmede açar, başlık ayrı (T-58.1)', () => {
    const html = renderToStaticMarkup(
      <TamamlananIslerTablosu
        isler={[
          {
            id: "86c1abc",
            baslik: "Kart",
            kapanisZamani: "2026-12-08T15:00:00Z",
            kapanisTarihiMetni: "8 Aralık 2026",
          },
        ]}
      />,
    );
    expect(html).toContain('href="https://app.clickup.com/t/86c1abc"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("ClickUp&#x27;ta aç ↗");
  });

  it('"ClickUp\'ta aç" kartı yeni sekmede açar, başlık ayrı (T-58.1)', () => {
    const html = renderToStaticMarkup(
      <TamamlananIslerTablosu
        isler={[
          {
            id: "86c1abc",
            baslik: "Kart",
            kapanisZamani: "2026-12-08T15:00:00Z",
            kapanisTarihiMetni: "8 Aralık 2026",
          },
        ]}
      />,
    );
    expect(html).toContain('href="https://app.clickup.com/t/86c1abc"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("ClickUp&#x27;ta aç ↗");
  });
});
