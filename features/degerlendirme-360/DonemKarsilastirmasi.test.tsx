import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  KARSILASTIRMA_METINLERI as M,
  varsayilanSecim,
  type PuanKaydi,
} from "@/lib/donem-karsilastirma";

import { DonemKarsilastirmasi } from "./DonemKarsilastirmasi";
import type { KarsilastirmaVerisi } from "@/lib/degerlendirme-360/karsilastirma-girdisi";

/** Açılış hâli: seçim paneldedir; açılışta varsayılan seçim ve "Toplam". */
function Acilis({ veri }: { veri: KarsilastirmaVerisi }) {
  return (
    <DonemKarsilastirmasi
      veri={veri}
      secim={varsayilanSecim(veri.secenekler)}
      tur="genel"
      secimDegisti={() => {}}
      turDegisti={() => {}}
    />
  );
}

const kayit = (donem: string, puan: number): PuanKaydi => ({
  donem,
  katilimciId: "ali",
  katilimciAdi: "Ali Kaya",
  ekip: "Kuzey",
  yetkinlik: "İletişim",
  degerlendirici: "genel",
  puan,
  akranEsigiAltinda: false,
});

const SECENEKLER = [
  { anahtar: "s3", ad: "Sprint 3" },
  { anahtar: "s2", ad: "Sprint 2" },
  { anahtar: "s1", ad: "Sprint 1" },
];

describe("İki dönem karşılaştırması ekranı (E5-T04)", () => {
  it("tek dönem varsa karşılaştırmanın yapılamayacağını yazar", () => {
    const html = renderToStaticMarkup(
      <Acilis
        veri={{
          secenekler: [SECENEKLER[0]],
          kayitlar: [kayit("s3", 3)],
          ekipPuanlari: [],
        }}
      />,
    );
    expect(html).toContain(M.tekDonem.replace(/'/g, "&#x27;"));
  });

  it("açılışta son iki ardışık dönem seçili; değişim yön yazısıyla", () => {
    const html = renderToStaticMarkup(
      <Acilis
        veri={{
          secenekler: SECENEKLER,
          kayitlar: [kayit("s2", 3), kayit("s3", 3.5), kayit("s1", 2)],
          ekipPuanlari: [
            { donem: "s2", ekip: "Kuzey", yetkinlik: "İletişim", puan: 2.6 },
            { donem: "s3", ekip: "Kuzey", yetkinlik: "İletişim", puan: 2.9 },
          ],
        }}
      />,
    );
    expect(html).toMatch(/Başlangıç: <strong[^>]*>Sprint 2<\/strong>/);
    expect(html).toMatch(/Karşılaştırma:.*<strong[^>]*>Sprint 3<\/strong>/);
    expect(html).toContain("Artış (+0,5)");
    // Ekip: 360'ın değeri (2,6 → 2,9), program değişimiyle yan yana.
    expect(html).toContain("2,6 / 5");
    expect(html).toContain("Artış (+0,3)");
    expect(html).toContain("Program değişimi");
    // Ardışık seçimde aradaki dönem yok.
    expect(html).not.toContain("Aradaki dönemler");
  });
});
