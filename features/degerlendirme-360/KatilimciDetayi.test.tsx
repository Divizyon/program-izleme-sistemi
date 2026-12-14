import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { KATILIMCI_DETAYI_METINLERI as M } from "./katilimci-detayi";
import { Detay, KatilimciDetayi } from "./KatilimciDetayi";
import type { KatilimciDetayiVerisi } from "./katilimci-detayi";

const DETAY: KatilimciDetayiVerisi = {
  ad: "Ali Kaya",
  ekip: "Kuzey",
  akranEsigiAltinda: true,
  turPuanlari: [
    { ad: "Öz", puan: { tur: "deger", deger: 4 } },
    { ad: "Akran (ekip arkadaşı)", puan: { tur: "akranYetersiz" } },
    { ad: "Mentor", puan: { tur: "deger", deger: 3 } },
    { ad: "Program yürütücüsü", puan: { tur: "yok" } },
  ],
  genelPuan: { tur: "akranYetersiz" },
  yetkinlikPuanlari: [{ yetkinlik: "İletişim", seviye: "Yeterli", puan: 3.5 }],
  ozAlgi: [
    {
      yetkinlik: "İletişim",
      oz: 4,
      digerleri: null,
      fark: null,
      etiket: null,
      neden: M.akranYetersiz,
    },
    {
      yetkinlik: "Takım çalışması",
      oz: 4.5,
      digerleri: 3.3,
      fark: 1.2,
      etiket: "Kör nokta",
      neden: null,
    },
  ],
  kimKime: null,
  degerlendirenler: null,
  metinler: [],
};

describe("KatilimciDetayi", () => {
  it("eşik altında 'Akran sayısı yetersiz' yazar, 'veri yok' yazmaz", () => {
    const html = renderToStaticMarkup(<Detay detay={DETAY} />);
    expect(html).toContain(M.akranYetersiz);
    expect(html.toLowerCase()).not.toContain("veri yok");
  });

  it("farkı işaretiyle ve 360'ın etiketiyle gösterir; 'yeterli' gibi etiket yazmaz", () => {
    const html = renderToStaticMarkup(<Detay detay={DETAY} />);
    expect(html).toContain("+1,2 (öz puan lehine)");
    expect(html).toContain("Kör nokta");
    expect(html).not.toContain("Gizli güç</td>");
  });

  it("kim kime yalnız veri varsa (Direktörlük) gösterilir", () => {
    const yok = renderToStaticMarkup(<Detay detay={DETAY} />);
    expect(yok).not.toContain("Kim kime hangi puanı verdi");
    const var_ = renderToStaticMarkup(
      <Detay
        detay={{
          ...DETAY,
          kimKime: [
            {
              yetkinlik: "İletişim",
              satirlar: [
                { degerlendiren: "Ceren Ak", tur: "Ekip arkadaşı", puan: 2.5 },
              ],
            },
          ],
          degerlendirenler: [
            { degerlendiren: "Ceren Ak", tur: "Ekip arkadaşı", ortalama: 2.5 },
          ],
        }}
      />,
    );
    expect(var_).toContain("Kim kime hangi puanı verdi");
    expect(var_).toContain("Ceren Ak");
  });

  it("katılımcı yoksa bunu yazar", () => {
    const html = renderToStaticMarkup(
      <KatilimciDetayi donemler={[]} iliskiler={null} />,
    );
    expect(html).toContain(M.katilimciYok);
  });
});
