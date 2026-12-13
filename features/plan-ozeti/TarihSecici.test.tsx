import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { TarihSecici } from "./TarihSecici";

// Form artık FiltreFormu (next/form, T-0.18); adresi useSearchParams'tan okur.
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

describe("TarihSecici (T-40.2)", () => {
  it("bugün seçiliyken tarih alanını max=bugun ile çizer ve 'Bugüne dön' göstermez", () => {
    const html = renderToStaticMarkup(
      <TarihSecici secilenGun="2026-12-09" bugun="2026-12-09" />,
    );

    expect(html).toContain("Değerlendirme tarihi");
    expect(html).toContain('name="tarih"');
    expect(html).toContain('value="2026-12-09"');
    expect(html).toContain('max="2026-12-09"');
    expect(html).not.toContain("Bugüne dön");
    expect(html).not.toContain("Geçmiş gün özeti");
  });

  it("geçmiş gün seçiliyken rozeti ve /program/ozet'e dönen 'Bugüne dön' bağlantısını gösterir", () => {
    const html = renderToStaticMarkup(
      <TarihSecici secilenGun="2026-12-07" bugun="2026-12-09" />,
    );

    expect(html).toContain('value="2026-12-07"');
    expect(html).toContain("Geçmiş gün özeti: 07.12.2026");
    expect(html).toContain("Bugüne dön");
    expect(html).toContain('href="/program/ozet"');
  });
});
