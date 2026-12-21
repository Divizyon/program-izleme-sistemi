import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { UrunSatiri } from "./urunler";
import { VitrinAyrintisi } from "./VitrinAyrintisi";

const URUN = {
  id: "u1",
  ad: "Divizyon Asistan",
  baglanti: "https://m.example/u1",
  uyeler: ["Ada Yılmaz", "Can Demir"],
  sprint: { durum: "eslesti", id: "3", ad: "Sprint 3" },
  olgunluk: "beta",
  olgunlukAdi: "Beta",
  kaynakAdi: "",
  ilkYayinAni: null,
  ilkYayinMetni: "12.12.2026",
  durum: "published",
  durumAdi: "Yayında",
  gecmisDonem: false,
  kategori: "Web",
  ekipAdi: "Ekip 3",
  platformlar: ["Web", "Mobil"],
  teknolojiler: ["React", "Next.js"],
  gorseller: ["https://d.example/kapak", "https://d.example/g1"],
} satisfies UrunSatiri;

const satir = (id: number, gecisMetni: string) => ({
  id,
  gecisMetni,
  gunMetni: null,
  tarihMetni: "01.12.2026",
  tahmini: false,
});

describe("VitrinAyrintisi (V2 penceresi)", () => {
  it("alanları, etiketleri, küçük resimleri ve olgunluk geçmişini gösterir", () => {
    const html = renderToStaticMarkup(
      <VitrinAyrintisi
        urun={URUN}
        gecmisler={{
          durum: "tamam",
          satirlar: {
            u1: [satir(1, "İlk seçim: Demo"), satir(2, "Demo → Beta")],
          },
        }}
        kapat={() => {}}
      />,
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain("Ada Yılmaz, Can Demir");
    expect(html).toContain("Sprint 3");
    expect(html).toContain("Ekip 3");
    expect(html).toContain("Kapak görselini göster");
    expect(html).toContain("Galeri 1 göster");
    expect(html.indexOf("İlk seçim: Demo")).toBeLessThan(
      html.indexOf("Demo → Beta"),
    );
    expect(html).toContain("https://m.example/u1");
  });

  it("geçmiş okunamadıysa ve kategori boşsa kırılmaz", () => {
    const html = renderToStaticMarkup(
      <VitrinAyrintisi
        urun={{ ...URUN, kategori: null, baglanti: null, gorseller: [] }}
        gecmisler={{ durum: "hata" }}
        kapat={() => {}}
      />,
    );
    expect(html).toContain("Olgunluk geçmişi okunamadı.");
    expect(html).not.toContain("Marketplace&#x27;te aç");
    expect(html).not.toContain("Kapak görselini göster");
  });
});
