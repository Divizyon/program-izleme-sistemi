import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  aktifOge,
  ALT_SEKMELER,
  MENU_TANIMI,
  panelMenusu,
  rozetEkle,
  uyariRozeti,
} from "./panel-menusu";
import { EKRANLAR, type Ekran } from "./yetki";

const sayfasiVar = (adres: string) =>
  existsSync(join(process.cwd(), "app", adres, "page.tsx"));

describe("panelMenusu", () => {
  it("Direktörlük bütün menüyü görür; adresler EKRANLAR'dan", () => {
    const gruplar = panelMenusu("direktor");
    expect(gruplar.map((g) => g.baslik)).toEqual([
      "Özet",
      "Uyarılar",
      "Raporlar",
      "Katılım",
      "Etkinlik",
      "Üretim",
      "Program",
      "360°",
      "Veri",
    ]);
    for (const oge of gruplar.flatMap((g) => g.ogeler)) {
      expect(oge.adres).toBe(EKRANLAR[oge.ekran].adres);
    }
  });

  it("rolü olmayan hesaba menü yok", () => {
    expect(panelMenusu(null)).toEqual([]);
  });

  it("menüdeki her ekranın sayfası var ve parametresiz açılıyor", () => {
    for (const { ogeler } of MENU_TANIMI) {
      for (const [ekran] of ogeler) {
        const { adres } = EKRANLAR[ekran];
        expect(adres, ekran).not.toContain("[");
        expect(sayfasiVar(adres), `${adres} sayfası yok`).toBe(true);
      }
    }
  });

  it("sayfası olan, parametresiz her ekran menüde (yeni ekran unutulmasın)", () => {
    const menude = new Set(
      MENU_TANIMI.flatMap((g) => g.ogeler.map(([e]) => e)),
    );
    const eksik = (Object.keys(EKRANLAR) as Ekran[]).filter(
      (e) =>
        !EKRANLAR[e].adres.includes("[") &&
        sayfasiVar(EKRANLAR[e].adres) &&
        !menude.has(e) &&
        !(e in ALT_SEKMELER),
    );
    expect(eksik).toEqual([]);
  });
});

describe("aktifOge", () => {
  const gruplar = panelMenusu("direktor");

  it("alt sekmenin üst ekranı menüde, alt sekmede üst ekran seçili", () => {
    const menude = new Set(
      MENU_TANIMI.flatMap((g) => g.ogeler.map(([e]) => e)),
    );
    for (const [alt, ust] of Object.entries(ALT_SEKMELER)) {
      expect(menude.has(ust as Ekran)).toBe(true);
      expect(
        aktifOge(gruplar, EKRANLAR[alt as Ekran].adres),
        `${alt} adresinde ${ust} seçili olmalı`,
      ).toBe(ust);
    }
  });

  it("tam adres ve altındaki sayfalar", () => {
    expect(aktifOge(gruplar, "/program")).toBe("ekip_listesi");
    expect(aktifOge(gruplar, "/program/bekleyen")).toBe("bekleyen_isler");
    expect(aktifOge(gruplar, "/program/tamamlanan")).toBe("tamamlanan_isler");
    expect(aktifOge(gruplar, "/program/ilerleme")).toBe("program_ilerlemesi");
    expect(aktifOge(gruplar, "/katilim/katilimcilar/abc")).toBe(
      "katilimci_listesi",
    );
  });

  it("en uzun eşleşen öğe seçilir", () => {
    expect(aktifOge(gruplar, "/katilim")).toBe("ekip_ozeti");
    expect(aktifOge(gruplar, "/katilim/haftalik")).toBe("haftalik_grafik");
  });

  it("menüde olmayan adreste aktif öğe yok; önek benzerliği eşleşmez", () => {
    expect(aktifOge(gruplar, "/")).toBeNull();
    expect(aktifOge(gruplar, "/programlar")).toBeNull();
  });
});

describe("uyarı rozeti (E7-T04)", () => {
  it('açık uyarı sayısını yazar; sıfırsa "Açık uyarı yok"', () => {
    expect(uyariRozeti(3)).toBe("3");
    expect(uyariRozeti(0)).toBe("Açık uyarı yok");
  });

  it("sayı okunamadıysa rozet yok", () => {
    expect(uyariRozeti(null)).toBeUndefined();
  });

  it("rozet yalnızca Uyarılar öğesine eklenir", () => {
    const gruplar = rozetEkle(panelMenusu("direktor"), "uyarilar", "4");
    const rozetliler = gruplar
      .flatMap((g) => g.ogeler)
      .filter((o) => o.rozet !== undefined);
    expect(rozetliler.map((o) => [o.ekran, o.rozet])).toEqual([
      ["uyarilar", "4"],
    ]);
  });
});
