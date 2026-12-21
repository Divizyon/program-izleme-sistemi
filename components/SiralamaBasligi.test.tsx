import type { MouseEvent, ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ORTAK_FILTRE_VARSAYILAN, filtreyiDegistir } from "@/lib/ortak-filtre";

import { SiralamaBasligi } from "./SiralamaBasligi";

const adres = vi.hoisted(() => ({ sorgu: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => adres.sorgu }));

const FILTRE = filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, { ekipler: ["A"] });

function ciz() {
  return renderToStaticMarkup(
    <SiralamaBasligi filtre={FILTRE} alan="devam">
      Devam Oranı
    </SiralamaBasligi>,
  );
}

/** Bileşenin döndürdüğü <th> içindeki bağlantının tıklama işleyicisi. */
function tiklamaIsleyicisi() {
  const th = SiralamaBasligi({
    filtre: FILTRE,
    alan: "devam",
    children: "Devam Oranı",
  }) as ReactElement<{
    children: ReactElement<{ onClick: (o: unknown) => void }>;
  }>;
  return th.props.children.props.onClick;
}

function olay(ek: Partial<MouseEvent<HTMLAnchorElement>> = {}) {
  return {
    defaultPrevented: false,
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    preventDefault: vi.fn(),
    ...ek,
  };
}

let replaceState: ReturnType<typeof vi.fn>;

beforeEach(() => {
  adres.sorgu = new URLSearchParams("ekip=A");
  replaceState = vi.fn();
  vi.stubGlobal("window", { history: { replaceState } });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SiralamaBasligi (T-29.1, T-0.16)", () => {
  it("sıralama yokken artana giden bağlantı; diğer filtreler korunur", () => {
    const html = ciz();
    expect(html).toContain('href="?ekip=A&amp;sirala=devam"');
    expect(html).not.toContain("aria-sort");
    expect(html).toContain("↕");
  });

  it("güncel sıralamayı adresten okur: artanken azalana gider", () => {
    adres.sorgu = new URLSearchParams("ekip=A&sirala=devam");
    const html = ciz();
    expect(html).toContain('aria-sort="ascending"');
    expect(html).toContain('href="?ekip=A&amp;sirala=devam&amp;yon=azalan"');
  });

  it("azalanken yine artana gider", () => {
    adres.sorgu = new URLSearchParams("ekip=A&sirala=devam&yon=azalan");
    const html = ciz();
    expect(html).toContain('aria-sort="descending"');
    expect(html).toContain('href="?ekip=A&amp;sirala=devam"');
  });

  it("tıklama sunucuya gitmez: adres replaceState ile değişir", () => {
    const o = olay();
    tiklamaIsleyicisi()(o);
    expect(o.preventDefault).toHaveBeenCalled();
    expect(replaceState).toHaveBeenCalledWith(null, "", "?ekip=A&sirala=devam");
  });

  it("yeni sekme ya da orta tık tarayıcıya bırakılır", () => {
    for (const ek of [{ ctrlKey: true }, { metaKey: true }, { button: 1 }]) {
      const o = olay(ek);
      tiklamaIsleyicisi()(o);
      expect(o.preventDefault).not.toHaveBeenCalled();
    }
    expect(replaceState).not.toHaveBeenCalled();
  });
});
