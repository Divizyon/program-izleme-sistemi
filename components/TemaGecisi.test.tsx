import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TemaGecisi } from "./TemaGecisi";

describe("TemaGecisi (195)", () => {
  const html = renderToStaticMarkup(<TemaGecisi />);

  it("kaydırmalı anahtar olarak çizilir; ilk çizimde Gündüz (kapalı, solda)", () => {
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('aria-label="Gece modu"');
    expect(html).toContain("translate-x-0");
  });

  it("süssüzdür: emoji ya da metin simgesi yok, tek vurgu marka sarısı", () => {
    expect(html).not.toMatch(/[☀☾]/u);
    expect(html).toContain("stroke-brand");
  });

  it("hareket azaltılınca kayma ve renk geçişi kapanır", () => {
    expect(html.match(/motion-reduce:transition-none/g)).toHaveLength(2);
  });
});
