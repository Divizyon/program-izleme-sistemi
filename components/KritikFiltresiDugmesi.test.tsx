import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORTAK_FILTRE_VARSAYILAN, filtreyiDegistir } from "@/lib/ortak-filtre";

import { KritikFiltresiDugmesi } from "./KritikFiltresiDugmesi";

const adres = vi.hoisted(() => ({ sorgu: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => adres.sorgu }));

beforeEach(() => {
  adres.sorgu = new URLSearchParams();
});

describe("KritikFiltresiDugmesi (T-28.1)", () => {
  it("kapalıyken açan adrese gidiyor, diğer filtreleri koruyor", () => {
    const html = renderToStaticMarkup(
      <KritikFiltresiDugmesi
        filtre={filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, { ekipler: ["A"] })}
      />,
    );
    expect(html).toContain('href="?ekip=A&amp;devam=kritik"');
    expect(html).toContain("Yalnızca Kritik Durumdakileri Göster");
    expect(html).toContain("(kapalı)");
  });

  it("açıkken kapatan adrese gidiyor", () => {
    const html = renderToStaticMarkup(
      <KritikFiltresiDugmesi
        filtre={filtreyiDegistir(ORTAK_FILTRE_VARSAYILAN, {
          devamFiltresi: true,
        })}
      />,
    );
    expect(html).toContain('href="?"');
    expect(html).toContain("açık");
  });

  it("tarayıcıda değişen sıralamayı taşır (T-0.16)", () => {
    // Sunucu sıralamasız çizdi; kullanıcı sonra tarayıcıda azalan sıraladı.
    adres.sorgu = new URLSearchParams("sirala=devam&yon=azalan");
    const html = renderToStaticMarkup(
      <KritikFiltresiDugmesi filtre={ORTAK_FILTRE_VARSAYILAN} />,
    );
    expect(html).toContain(
      'href="?devam=kritik&amp;sirala=devam&amp;yon=azalan"',
    );
  });
});
