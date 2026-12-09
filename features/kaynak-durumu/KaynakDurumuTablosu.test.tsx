import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { kaynakDurumlari } from "@/lib/kaynak-durumu";

import { KaynakDurumuTablosu } from "./KaynakDurumuTablosu";

const html = renderToStaticMarkup(
  <KaynakDurumuTablosu
    durumlar={kaynakDurumlari({
      gunluk: { durum: "tamam", satir: null },
      degerlendirme: {
        durum: "tamam",
        satir: {
          started_at: "2026-12-08T21:30:00Z",
          finished_at: "2026-12-08T21:30:00Z",
          result: "partial",
        },
      },
      marketplace: { durum: "hata" },
      clickup: {
        durum: "tamam",
        satir: {
          started_at: "2026-12-09T06:00:00Z",
          finished_at: "2026-12-09T06:02:00Z",
          result: "failed",
        },
      },
    })}
  />,
);

describe("KaynakDurumuTablosu (T-12.3)", () => {
  it("dört kaynağı ayrı satırlarda, zaman ve sonuçla gösterir", () => {
    expect(html.match(/<th scope="row"/g)).toHaveLength(4);
    expect(html).toContain("Henüz güncellenmedi");
    expect(html).toContain("09.12.2026 00:30");
    expect(html).toContain("Kısmi başarılı");
    expect(html).toContain("Durum okunamadı");
    expect(html).toContain("09.12.2026 09:02");
    expect(html).toContain("Başarısız");
    expect(html).toContain("bg-destructive-subtle");
  });

  it("'Şimdi aktar' düğmesi ve 24 saat uyarısı yok", () => {
    expect(html).not.toContain("<button");
    expect(html).not.toMatch(/Şimdi aktar/i);
    expect(html).not.toMatch(/24 saat/i);
  });
});
