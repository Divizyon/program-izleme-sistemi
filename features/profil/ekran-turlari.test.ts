import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { MENU_TANIMI, panelMenusu } from "@/lib/panel-menusu";
import { EKRANLAR } from "@/lib/yetki";

import { EKRAN_TURLARI, ekranTuru } from "./ekran-turlari";

/** Yalnız başka bir ekrana yönlenen adresler. */
const YONLENEN = ["/katilim/katilimcilar", "/yeni-medya", "/animasyon"];

const kaynak = ["app", "features", "components", "lib"]
  .flatMap((k) =>
    readdirSync(k, { recursive: true, encoding: "utf8" }).map((d) =>
      join(k, d),
    ),
  )
  .filter(
    (d) =>
      /\.tsx?$/.test(d) &&
      !d.includes(".test.") &&
      !d.includes("ekran-turlari"),
  )
  .map((d) => readFileSync(d, "utf8"))
  .join("\n");

describe("ekran turları", () => {
  it("menüdeki her sayfanın turu var", () => {
    expect(MENU_TANIMI.length).toBeGreaterThan(0);
    const adresler = panelMenusu("direktor")
      .flatMap((g) => g.ogeler)
      .flatMap((o) => o.adres ?? []);
    expect(adresler.length).toBeGreaterThan(15);
    expect(adresler.filter((a) => !ekranTuru(a))).toEqual([]);
  });

  it("sayfası olan her ekranın turu var", () => {
    const eksik = Object.values(EKRANLAR)
      .map((e) => e.adres)
      .filter((a) => existsSync(join("app", a, "page.tsx")))
      .filter(
        (a) => !YONLENEN.includes(a) && !ekranTuru(a.replace(/\[.*\]/, "1")),
      );
    expect(eksik).toEqual([]);
  });

  it("bilinmeyen adreste tur yok", () => {
    expect(ekranTuru("/giris")).toBeNull();
  });

  it("bölüm ve düğme adları ekranların kaynağında geçiyor", () => {
    const adlar = Object.values(EKRAN_TURLARI)
      .flat()
      .flatMap(({ hedef }) => {
        if (typeof hedef === "string") return [];
        if ("bolum" in hedef) return [hedef.bolum];
        if ("dugme" in hedef) return [hedef.dugme];
        return [...hedef.css.matchAll(/="([^"]+)"/g)].map((m) => m[1]);
      });
    expect([...new Set(adlar)].filter((ad) => !kaynak.includes(ad))).toEqual(
      [],
    );
  });
});
