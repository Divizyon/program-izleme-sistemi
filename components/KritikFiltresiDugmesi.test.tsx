import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ORTAK_FILTRE_VARSAYILAN, filtreyiDegistir } from "@/lib/ortak-filtre";

import { KritikFiltresiDugmesi } from "./KritikFiltresiDugmesi";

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
});
