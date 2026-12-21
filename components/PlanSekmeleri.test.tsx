import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PlanSekmeleri } from "./PlanSekmeleri";

describe("PlanSekmeleri (T-44.1)", () => {
  it("iki sekme, seçili olan işaretli", () => {
    const html = renderToStaticMarkup(<PlanSekmeleri aktif="ilk_guncel" />);
    expect(html).toContain('href="/program/ozet"');
    expect(html).toContain('href="/program/ozet/plan-degisimi"');
    expect(html).toMatch(/aria-current="page"[^>]*>İlk ve güncel plan</);
    expect(html).not.toMatch(/aria-current="page"[^>]*>Özet</);
  });
});
