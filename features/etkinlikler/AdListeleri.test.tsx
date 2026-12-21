import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AdListeleriBolumu } from "./AdListeleri";
import type { AdListeleri } from "./ad-listeleri";

const render = (
  listeler: Omit<AdListeleri, "karsilastirma"> &
    Partial<Pick<AdListeleri, "karsilastirma">>,
) =>
  renderToStaticMarkup(
    <AdListeleriBolumu listeler={{ karsilastirma: null, ...listeler }} />,
  );

describe("AdListeleriBolumu", () => {
  it("iki ayrı liste ve Online yazısı", () => {
    const html = render({
      kayitOlanlar: { durum: "adlar", adlar: ["Veli Aydın"] },
      katilanlar: {
        durum: "adlar",
        satirlar: [
          { kullaniciId: "u1", ad: "Ali Demir", online: false },
          { kullaniciId: "u2", ad: "Zeynep Kaya", online: true },
        ],
      },
    });
    expect(html).toContain("Kayıt olanlar (Luma)");
    expect(html).toContain("Katılanlar (Dijital Günlük)");
    expect(html).toContain("Veli Aydın");
    expect(html).toContain("Ali Demir");
    expect(html.match(/Online/g)).toHaveLength(1);
    expect(html).not.toContain("Kayıt oldu");
    expect(html).not.toContain("Kayıtsız katıldı");
  });

  it("sprint etkinliğinde yalnızca katılanlar bölümü çizilir", () => {
    const html = render({
      kayitOlanlar: null,
      katilanlar: {
        durum: "adlar",
        satirlar: [{ kullaniciId: "u1", ad: "Ali Demir", online: false }],
      },
    });
    expect(html).toContain("Katılanlar (Dijital Günlük)");
    expect(html).not.toContain("Kayıt olanlar");
  });

  it("Luma gelmediğinde uyarı yazar, boş liste çizmez", () => {
    const html = render({
      kayitOlanlar: {
        durum: "henuz_alinmadi",
        metin: "Etkinlik verisi henüz alınmadı: Luma kayıtları",
      },
      katilanlar: { durum: "adlar", satirlar: [] },
    });
    expect(html).toContain("Etkinlik verisi henüz alınmadı: Luma kayıtları");
    expect(html).toContain("Bu etkinlikte katılan yok.");
  });

  it("Günlük okunamadıysa katılanlar yerine uyarı yazar", () => {
    const html = render({
      kayitOlanlar: null,
      katilanlar: {
        durum: "henuz_alinmadi",
        metin: "Etkinlik verisi henüz alınmadı: Dijital Günlük",
      },
    });
    expect(html).toContain("Etkinlik verisi henüz alınmadı: Dijital Günlük");
    expect(html).not.toContain("Bu etkinlikte katılan yok.");
  });

  it("karşılaştırma üç grubu sayılarıyla çizer; boş grup 'Yok.' yazar", () => {
    const html = render({
      kayitOlanlar: { durum: "adlar", adlar: ["Veli Aydın"] },
      katilanlar: { durum: "adlar", satirlar: [] },
      karsilastirma: {
        kayitliGelmeyenler: ["Veli Aydın"],
        kayitsizGelenler: [],
        eslesmeyenler: ["Ece Test"],
      },
    });
    expect(html).toContain("Kayıt yaptırıp gelmeyenler");
    expect(html).toContain("Kayıt yaptırmadan gelenler");
    expect(html).toContain("Eşleşmedi");
    expect(html).toContain("Ece Test");
    expect(html).toContain("Yok.");
  });
});
