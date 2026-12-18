import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { OzetKartDurumu } from "./kart-durumu";
import { OzetKarti } from "./OzetKarti";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

function ciz(durum: OzetKartDurumu, icerik?: string) {
  return renderToStaticMarkup(
    <OzetKarti kod="katilim" baslik="Katılım" durum={durum}>
      {icerik && <p>{icerik}</p>}
    </OzetKarti>,
  );
}

describe("OzetKarti (E8-T06)", () => {
  it("hatada veri yok; E4'ün uyarısı ve Tekrar dene; zaman satırı yok (19 Ara)", () => {
    const html = ciz(
      {
        tur: "hata",
        kaynak: "gunluk",
        sonGuncelleme: {
          durum: "var",
          zamanMetni: "14.12.2026 08:00",
          sonuc: null,
          sonucMetni: null,
        },
      },
      "Devam %87",
    );
    expect(html).toContain("Dijital Günlük&#x27;e şu an ulaşılamıyor.");
    expect(html).toContain("Tekrar dene");
    expect(html).not.toContain("Son başarılı güncelleme");
    expect(html).not.toContain("14.12.2026 08:00");
    expect(html).not.toContain("Devam %87");
    expect(html).not.toContain("Önceki veri gösteriliyor");
  });

  it("hatada hiç başarılı okuma yoksa da zaman satırı yok; Tekrar dene var", () => {
    const html = ciz({
      tur: "hata",
      kaynak: null,
      sonGuncelleme: { durum: "yok", metin: "—" },
    });
    expect(html).not.toContain("Son başarılı güncelleme");
    expect(html).toContain("Tekrar dene");
  });

  it("boş durumda ortak 'Veri yok'; Yenile yok (19 Ara)", () => {
    const html = ciz({
      tur: "bos",
      kaynak: "marketplace",
      sonGuncelleme: { durum: "yok", metin: "—" },
    });
    expect(html).toContain("Veri yok");
    expect(html).not.toContain("Yenile");
    expect(html).not.toContain('role="alert"');
  });

  it("içerikte kart içeriği; kısmi çalışmada 'Bazı kayıtlar alınamadı.'", () => {
    const html = ciz(
      {
        tur: "icerik",
        kaynak: "marketplace",
        sonGuncelleme: {
          durum: "var",
          zamanMetni: "15.12.2026 09:30",
          sonuc: "partial",
          sonucMetni: "Kısmi başarılı",
        },
      },
      "Ürünler",
    );
    expect(html).toContain("Ürünler");
    expect(html).toContain("Bazı kayıtlar alınamadı.");
    expect(html).not.toContain("Yenile");
  });
});
