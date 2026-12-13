import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { FiltreFormu, formAnahtari } from "./FiltreFormu";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("ekip=A"),
}));

describe("FiltreFormu (T-0.18)", () => {
  it("alanları ve gizli alanları bir form içinde çizer; JS'siz de GET formu", () => {
    const html = renderToStaticMarkup(
      <FiltreFormu className="flex" role="search">
        <input type="hidden" name="devam" value="kritik" />
        <button type="submit">Göster</button>
      </FiltreFormu>,
    );
    expect(html).toMatch(/^<form[^>]*class="flex"/);
    expect(html).toContain('role="search"');
    expect(html).not.toContain('method="post"');
    expect(html).toContain(
      '<input type="hidden" name="devam" value="kritik"/>',
    );
  });

  it("form adres değişince yeniden kurulur; sıralama değişince kurulmaz", () => {
    expect(formAnahtari(new URLSearchParams("ekip=A&tarih=2026-12-09"))).toBe(
      "ekip=A&tarih=2026-12-09",
    );
    expect(
      formAnahtari(new URLSearchParams("ekip=A&sirala=devam&yon=azalan")),
    ).toBe("ekip=A");
  });
});
