import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import type { TumListeModeli } from "./tum-liste";
import { TumListeGorunumu } from "./TumListeGorunumu";

const adres = vi.hoisted(() => ({ sorgu: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(adres.sorgu),
}));

const model: TumListeModeli = {
  sprintAdlari: ["S1", "S2", "S3"],
  ekipler: ["360", "Marketplace"],
  kisiler: Array.from({ length: 12 }, (_, i) => ({
    id: `k${i}`,
    ad: `Kişi ${i} Soyad`,
    ekip: i % 2 ? "360" : null,
    etkinlikOrani: 50 + i,
    aktiflik: i === 0 ? null : 40 + i,
    sprintler: [],
    katildigiSprint: i % 4,
    ortalamaDevam: 60,
  })),
};

describe("TumListeGorunumu", () => {
  const html = renderToStaticMarkup(
    <TumListeGorunumu
      model={model}
      yetkinlik={{ durum: "tamam", kisiler: {} }}
    />,
  );

  it("program ve ekip seçimi üstte, sayfa başına 10 kişi", () => {
    expect(html).toContain('aria-label="Program ve ekip filtresi"');
    expect(html).toContain(">Yazılım Programı<");
    expect(html).toContain('aria-label="Ekip"');
    expect(html).toContain(">Tümü<");
    expect(html).not.toContain('aria-label="Squad"');
    expect((html.match(/aria-haspopup="dialog"/g) ?? []).length).toBe(10);
    expect(html).toContain("1–10 / 12 katılımcı");
  });

  it("adresteki kişinin kartı açılır; bilinmeyen kişide kart yok", () => {
    const ciz = (sorgu: string) => {
      adres.sorgu = sorgu;
      return renderToStaticMarkup(
        <TumListeGorunumu
          model={model}
          yetkinlik={{ durum: "tamam", kisiler: {} }}
        />,
      );
    };
    expect(ciz("kisi=k11")).toContain('aria-label="Kişi 11 Soyad kartı"');
    const kart = ciz("kisi=k11").split("<dialog")[1]!;
    expect(kart).toContain("İterasyon katılım oranı");
    expect(kart).not.toContain(">K1<");
    expect(kart).not.toContain("<thead");
    expect(ciz("kisi=yok")).not.toContain("<dialog");
    expect(ciz("")).not.toContain("<dialog");
  });

  it("sütunlar ve değerler: sprint x / n, ekipsiz —", () => {
    for (const b of [
      "Etkinlik katılımı",
      "Sprint",
      "Ort. devam",
      "Task",
      "İterasyon katılım oranı",
    ]) {
      expect(html).toContain(`>${b}</th>`);
    }
    expect(html).not.toContain(">Aktiflik</th>");
    expect(html).not.toContain(">Teslime</th>");
    expect(html).toContain("1 / 3");
    expect(html).toContain(">—<");
  });

  it("satırın tamamı tıklanır; profil dairesi ve ad altı çizgisi yok", () => {
    expect((html.match(/<tr class="[^"]*cursor-pointer/g) ?? []).length).toBe(
      10,
    );
    expect(html).not.toContain(">KS<");
    expect(html).not.toContain(">K0<");
    expect(html).not.toContain("hover:underline");
  });
});
