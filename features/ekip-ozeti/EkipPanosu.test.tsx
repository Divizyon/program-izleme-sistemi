import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EkipPanosu, type UretimOzeti } from "./EkipPanosu";
import type { Pano } from "./pano";

const pano: Pano = {
  kisi: 2,
  dagilim: { katildi: 7, online: 1, mazeretli: 1, katilmadi: 3 },
  oran: 66.7,
  durumlar: { normal: 1, sinirda: 0, kritik: 1 },
  aktivasyon: { aktif: 1, dusuk: 0, pasif: 1 },
  haftalar: [1, 2, 4],
  ekipler: [
    {
      id: "1",
      ad: "Çınar",
      uye: 2,
      oran: 66.7,
      haftalik: [75, null, 50],
      kritik: 1,
      fark: -25,
    },
  ],
};
const ciz = (p: Pano, uretim: UretimOzeti | null) =>
  renderToStaticMarkup(<EkipPanosu pano={p} uretim={uretim} esik={80} />);

describe("EkipPanosu", () => {
  it("üretim: hedef ve önceki ay farkı", () => {
    const html = ciz(pano, {
      gerceklesen: 44,
      hedef: 53,
      hedefMetni: "53",
      oncekiAyFarki: 11,
    });
    expect(html).toContain("/ 53 hedef");
    expect(html).toContain("9 ürün");
    expect(html).toContain("▲ +11 önceki aya göre<");
  });

  it("hedef ve ay sonu kaydı yoksa fark uydurulmaz", () => {
    const html = ciz(pano, {
      gerceklesen: 11,
      hedef: null,
      hedefMetni: "Hedef girilmedi",
      oncekiAyFarki: null,
    });
    expect(html).toContain("Hedef girilmedi");
    expect(html).not.toContain("önceki aya göre");
    expect(html).not.toContain("Hedefe kalan");
  });

  it("PO'nun kaldırdığı yazılar çıkmaz (23 Aralık)", () => {
    const html = ciz(pano, {
      gerceklesen: 11,
      hedef: 33,
      hedefMetni: "33",
      oncekiAyFarki: null,
    });
    expect(html).toContain("Üretilen ürün");
    for (const yazi of [
      "Ekipler<",
      "yayındaki ürün",
      "gerçekleşme",
      "son sprintte",
      "önceki sprint",
      "kişiden",
      "Ekiplerin katılımı",
    ])
      expect(html).not.toContain(yazi);
  });

  it("haftalık çizgi eksik haftayı atlar; değer yoksa —", () => {
    const html = ciz(pano, null);
    expect(html).toContain("1. hafta %75, 2. hafta —, 4. hafta %50");
    expect(html).toContain("Marketplace verisi alınamadı");
    expect(html).not.toContain("NaN");
  });

  it("etkinlik yokken boş hâl", () => {
    const html = ciz(
      {
        ...pano,
        oran: null,
        aktivasyon: null,
        haftalar: [],
        dagilim: { katildi: 0, online: 0, mazeretli: 0, katilmadi: 0 },
        ekipler: [],
      },
      null,
    );
    expect(html).toContain("Veri yok");
    expect(html).not.toContain("NaN");
  });
});
