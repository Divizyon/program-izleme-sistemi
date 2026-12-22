import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { OkunanUyari } from "@/lib/uyari-kayit";

import { AcikUyarilar } from "./AcikUyarilar";

const uyari: OkunanUyari = {
  id: "1",
  tur: "talep_yanit_bekliyor",
  konu: { tur: "ekip", id: "7" },
  ekipRef: "7",
  aciklama: "3 talep 10 günden uzun süredir yanıt bekliyor",
  deger: 3,
  esik: 10,
  baglanti: "/program/ilerleme",
  ilkGorulme: "2026-12-15T08:00:00Z",
  sonGorulme: "2026-12-15T08:00:00Z",
  durum: "acik",
  kapanma: null,
  kapanmaNedeni: null,
  kararDurumu: "pending",
  kararNotu: null,
};

const render = (uyarilar: readonly OkunanUyari[]) =>
  renderToStaticMarkup(<AcikUyarilar uyarilar={uyarilar} />);

describe("AcikUyarilar", () => {
  it("tür, açıklama, değer / eşik, karar durumu ve kaynağı gösterir", () => {
    const html = render([uyari]);
    expect(html).toContain("Talep yanıt bekliyor");
    expect(html).toContain(uyari.aciklama);
    expect(html).toContain("Değer / eşik: 3 / 10");
    expect(html).toContain("Karar alınmadı");
    expect(html).toContain('href="/talep-destek"');
  });

  it("eşiksiz uyarıda eşik yerine çizgi, kararlıda Karar alındı yazar", () => {
    const html = render([{ ...uyari, esik: null, kararDurumu: "decided" }]);
    expect(html).toContain("Değer / eşik: 3 / —");
    expect(html).toContain("Karar alındı");
  });

  it("başka siteye giden bağlantıyı göstermez", () => {
    // Kayıttaki yol yalnız hedefi bulunamayan uyarıda kullanılır.
    expect(
      render([{ ...uyari, tur: "ekip_dikkat", baglanti: "//kotu.example" }]),
    ).not.toContain("href=");
  });

  it("uyarı yoksa Açık uyarı yok yazar", () => {
    expect(render([])).toContain("Açık uyarı yok.");
  });
});
