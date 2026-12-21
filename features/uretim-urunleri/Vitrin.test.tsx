import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { UrunSatiri } from "./urunler";
import { Vitrin } from "./Vitrin";

const GECMIS = { durum: "tamam", satirlar: {} } as const;

const urun = (id: string, ek: Partial<UrunSatiri> = {}): UrunSatiri => ({
  id,
  ad: `Ürün ${id}`,
  baglanti: null,
  uyeler: [],
  sprint: { tur: "yok" } as unknown as UrunSatiri["sprint"],
  olgunluk: null,
  olgunlukAdi: "",
  kaynakAdi: "",
  ilkYayinAni: null,
  ilkYayinMetni: "Belirtilmemiş",
  durum: "published",
  durumAdi: "Yayında",
  gecmisDonem: false,
  kategori: null,
  ekipAdi: "Bireysel",
  platformlar: [],
  teknolojiler: [],
  gorseller: [],
  ...ek,
});

describe("Vitrin (Marketplace ürünleri, V2)", () => {
  it("yalnızca öndeki kart etkileşimli; arkadakiler gizli ve öne getirilebilir", () => {
    const html = renderToStaticMarkup(
      <Vitrin
        gecmisler={GECMIS}
        urunler={[
          urun("a", {
            kategori: "Web",
            baglanti: "https://m.example/a",
            teknolojiler: ["A", "B", "C", "D", "E"],
          }),
          urun("b"),
          urun("c"),
        ]}
      />,
    );
    expect(
      html.match(/aria-hidden="true" style="transform:rotateY/g),
    ).toHaveLength(2);
    expect(html).toContain("Ürün b ürününü öne getir");
    expect(html).not.toContain("Ürün a ürününü öne getir");
    expect(html).toContain("Ürün a Marketplace sayfasını yeni sekmede aç");
    expect(html).toContain("+2");
    expect(html).toContain("1. ürün / 3 · Web");
    // Kategorisiz düğümü yalnızca kategorisi boş ürün varken.
    expect(html).toContain("Kategorisiz");
  });

  it("platform ve kategori düğmeleri Marketplace'in sabit listesinden", () => {
    const html = renderToStaticMarkup(
      <Vitrin urunler={[urun("a")]} gecmisler={GECMIS} />,
    );
    for (const ad of ["Masaüstü", "Araç/Kütüphane", "Blockchain"])
      expect(html).toContain(ad);
  });
});
