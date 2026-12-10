import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { HENUZ_GUNCELLEME_YOK } from "@/lib/son-guncelleme";

import { SonGuncellemeBilgisi } from "./SonGuncellemeBilgisi";

describe("SonGuncellemeBilgisi (T-24.1)", () => {
  it("zamanı ve sonuç rozetlerini DESIGN.md token'larıyla gösterir", () => {
    const basarili = renderToStaticMarkup(
      <SonGuncellemeBilgisi
        bilgi={{
          durum: "var",
          zamanMetni: "08.12.2026 09:15",
          sonuc: "success",
          sonucMetni: "Başarılı",
        }}
      />,
    );
    expect(basarili).toContain("Son güncelleme:");
    expect(basarili).toContain("08.12.2026 09:15");
    expect(basarili).toContain("Başarılı");
    expect(basarili).toContain("bg-success-subtle");
    expect(basarili).toContain("nokta-success");

    const kismi = renderToStaticMarkup(
      <SonGuncellemeBilgisi
        bilgi={{
          durum: "var",
          zamanMetni: "08.12.2026 14:45",
          sonuc: "partial",
          sonucMetni: "Kısmi başarılı",
        }}
      />,
    );
    expect(kismi).toContain("Kısmi başarılı");
    expect(kismi).toContain("bg-warning-subtle");
    expect(kismi).toContain("nokta-warning");

    const basarisiz = renderToStaticMarkup(
      <SonGuncellemeBilgisi
        bilgi={{
          durum: "var",
          zamanMetni: "09.12.2026 00:40",
          sonuc: "failed",
          sonucMetni: "Başarısız",
        }}
      />,
    );
    expect(basarisiz).toContain("Başarısız");
    expect(basarisiz).toContain("bg-destructive-subtle");
    expect(basarisiz).toContain("nokta-destructive");
  });

  it("kayıt yoksa 'Henüz güncelleme kaydı yok' metnini gösterir", () => {
    const html = renderToStaticMarkup(
      <SonGuncellemeBilgisi
        bilgi={{ durum: "yok", metin: HENUZ_GUNCELLEME_YOK }}
      />,
    );
    expect(html).toContain("Son güncelleme: Henüz güncelleme kaydı yok");
  });
});
