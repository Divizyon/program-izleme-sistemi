import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EkipDurumuHucresi, GerideGostergesi } from "./EkipDurumu";

describe("GerideGostergesi (T-49.1 · AC-49.1)", () => {
  it("geride ekip sayısını vurgulu token ile gösterir; 'Veri eksik' ekipleri saymaz", () => {
    const html = renderToStaticMarkup(
      <GerideGostergesi
        durumlar={[
          { durum: "geride", gecikmisKartlar: ["U-1"], tarihiEksikKartlar: [] },
          { durum: "veri_eksik", tarihiEksikKartlar: ["U-2"] },
          { durum: "planinda" },
        ]}
      />,
    );

    expect(html).toContain('aria-label="Geride ekip göstergesi"');
    expect(html).toContain("Geride ekip");
    expect(html).toContain(">1<");
    expect(html).toContain("bg-destructive-subtle");
    expect(html).toContain("nokta-destructive");
  });

  it("geride ekip yoksa 0 yazar ve uyarı rengi kullanmaz", () => {
    const html = renderToStaticMarkup(
      <GerideGostergesi
        durumlar={[
          { durum: "veri_eksik", tarihiEksikKartlar: ["U-2"] },
          { durum: "planinda" },
        ]}
      />,
    );

    expect(html).toContain("Geride ekip");
    expect(html).toContain(">0<");
    expect(html).not.toContain("bg-destructive-subtle");
  });
});

describe("EkipDurumuHucresi (T-49.1 · AC-49.2)", () => {
  it("Geride satırında yazılı 'Geride' etiketi, gecikmiş kart sayısı ve en uzun gecikmeyi gösterir", () => {
    const html = renderToStaticMarkup(
      <EkipDurumuHucresi
        durum={{
          durum: "geride",
          gecikmisKartlar: ["US-1", "US-2"],
          tarihiEksikKartlar: [],
        }}
        metin="Geride"
        enUzunGecikmeGunu={5}
        gecikmisAdresi="/program/gecikmis?program=1&ekip=izleme"
      />,
    );

    expect(html).toContain("Geride");
    expect(html).toContain("bg-destructive-subtle");
    expect(html).toContain("nokta-destructive");
    expect(html).toContain("En uzun gecikme: 5 gün");
    expect(html).toContain("Gecikmiş (2)");
    expect(html).toContain(
      'href="/program/gecikmis?program=1&amp;ekip=izleme"',
    );
    expect(html).toContain("US-1, US-2");
  });

  it("Veri eksik satırında 'Geride' etiketi göstermez", () => {
    const html = renderToStaticMarkup(
      <EkipDurumuHucresi
        durum={{ durum: "veri_eksik", tarihiEksikKartlar: ["US-3"] }}
        metin="Veri eksik"
      />,
    );

    expect(html).toContain("Veri eksik");
    expect(html).toContain("bg-warning-subtle");
    expect(html).not.toContain("Geride");
  });
});
