import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { direktorlukOzeti, type TopluSatir } from "@/lib/direktorluk-toplu";

import { direktorlukTopluErisimi } from "./erisim";
import { EKIP_BASLIGI, PROGRAM_BASLIGI, TopluOranlar } from "./TopluOranlar";

const satirlar: TopluSatir[] = [
  { ekip_id: "e-b", ekip_adi: "Ekip B", katildi: 30, payda: 60 },
  { ekip_id: "e-a", ekip_adi: "Ekip A", katildi: 9, payda: 10 },
  { ekip_id: "e-c", ekip_adi: "Çınar", katildi: 0, payda: 0 },
];

function render(veri: readonly TopluSatir[]): string {
  return renderToStaticMarkup(
    createElement(TopluOranlar, { ozet: direktorlukOzeti(veri) }),
  );
}

describe("Direktörlük toplu ekranı · erişim", () => {
  it("Direktörlük ve program ekibi açar", () => {
    expect(direktorlukTopluErisimi({ rol: "direktorluk" })).toBe(200);
    expect(direktorlukTopluErisimi({ rol: "program_ekibi" })).toBe(200);
  });

  it("mentor ve rolsüz kullanıcı 403, oturumsuz 401 alır", () => {
    expect(direktorlukTopluErisimi({ rol: "mentor" })).toBe(403);
    expect(direktorlukTopluErisimi({ rol: null })).toBe(403);
    expect(direktorlukTopluErisimi(null)).toBe(401);
  });
});

describe("Direktörlük toplu ekranı · içerik", () => {
  it("iki bölüm başlığını gösterir", () => {
    const html = render(satirlar);
    expect(html).toContain(PROGRAM_BASLIGI);
    expect(html).toContain(EKIP_BASLIGI);
  });

  it("program ortalamasını günler üzerinden gösterir", () => {
    // 39 / 70 = %55,7 (ekip oranlarının ortalaması %70 olurdu)
    expect(render(satirlar)).toContain("%55,7");
  });

  it("ekipleri ada göre sıralı ve oranlarıyla gösterir; payda 0 ise —", () => {
    const html = render(satirlar);
    const a = html.indexOf("Ekip A");
    const b = html.indexOf("Ekip B");
    const c = html.indexOf("Çınar");
    expect(a).toBeGreaterThan(-1);
    expect(a).toBeLessThan(b);
    expect(c).toBeLessThan(a); // tr-TR: Ç, E'den önce gelir
    expect(html).toContain("%90,0");
    expect(html).toContain("%50,0");
    expect(html).toContain("—");
  });

  it("katılımcı detayına bağlantı ve kişi bazlı sayı içermez", () => {
    const html = render(satirlar);
    expect(html).not.toMatch(/<a\b/);
    expect(html).not.toContain("href");
    // Ham gün sayıları (Katıldı / payda) ekranda yer almaz; yalnızca oran.
    expect(html).not.toMatch(/>\s*(9|10|30|60|39|70)\s*</);
  });

  it("veri yoksa ekip tablosu yerine bilgi ve program oranı — gösterir", () => {
    const html = render([]);
    expect(html).toContain("Henüz devam verisi yok.");
    expect(html).not.toContain("<table");
    expect(html).toContain("—");
  });
});
