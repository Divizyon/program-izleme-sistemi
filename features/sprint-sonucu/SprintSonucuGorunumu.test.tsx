import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { SquadIlerlemesi } from "@/lib/sprint-squad-ilerlemesi";

import { SprintSonucuGorunumu } from "./SprintSonucuGorunumu";

const squad = (
  id: number,
  ad: string,
  toplam: number,
  sprintSonu: number,
  sonradan: number,
): SquadIlerlemesi => ({
  id,
  ad,
  toplam,
  plan: [],
  tamamlanan: [],
  tamamlananToplam: sprintSonu + sonradan,
  sprintSonu,
  sonradan,
  acik: toplam - sprintSonu - sonradan,
  haftaSayisi: 4,
});

const metin = (html: string) => html.replace(/<[^>]+>/g, " ");

describe("SprintSonucuGorunumu (PO revizeleri, 23 Ara)", () => {
  const html = renderToStaticMarkup(
    <SprintSonucuGorunumu
      squadlar={[
        squad(1, "Kuzey", 20, 19, 1),
        squad(2, "Güney", 20, 15, 2),
        squad(3, "Batı", 20, 10, 2),
      ]}
    />,
  );
  const yazi = metin(html);

  it("kartlarda sonradan ve açık alt yazıları yok", () => {
    expect(yazi).not.toContain("sonradan bitti");
    expect(yazi).not.toMatch(/Hâlâ açık \d+ iş ·/);
    expect(yazi).not.toContain("nihai %");
  });

  it("squad tablosu: yeni sütun adları, açıklama ve squad kodu yok", () => {
    expect(yazi).toContain("Tamamlanan iş");
    expect(yazi).toContain("Sonradan tamamlanan iş");
    expect(yazi).toContain("Açık kalan iş");
    expect(yazi).not.toContain("sonradan biten ve açık kalan");
    expect(html).not.toMatch(/SQUAD 0|Squad 0/);
  });

  it("başarı tablosu: yalnız Ekip, Nihai başarı (yüzde), Durum; eşik ipucu rozette", () => {
    expect(yazi).toContain("Nihai başarı");
    expect(yazi).not.toContain("Sprint sonu ");
    expect(yazi).not.toContain("20 / 20");
    expect(yazi).not.toContain("17 / 20");
    expect(html).toContain('role="tooltip"');
    expect(yazi).toContain("≥ %90");
    expect(yazi).toContain("%80–89");
    expect(html).toContain("&lt; %80");
    expect(yazi).not.toContain("İyi ≥ %90 · Takipte");
  });

  it("genel sonuç: Açık iş, sprint sonu başarı ve (örnek) yok", () => {
    expect(yazi).toContain("Açık iş");
    expect(yazi).not.toContain("Hâlâ açık");
    expect(yazi).not.toContain("Sprint sonu başarı");
    expect(yazi).not.toContain("(örnek)");
  });

  it("sonradan tamamlanan yokken her squad'a 1 örnek; halka toplamı yazar", () => {
    const bos = metin(
      renderToStaticMarkup(
        <SprintSonucuGorunumu
          squadlar={[
            squad(1, "Kuzey", 24, 20, 0),
            squad(2, "Güney", 20, 15, 0),
            squad(3, "Batı", 20, 12, 0),
            squad(4, "Doğu", 20, 18, 0),
          ]}
        />,
      ),
    );
    expect(bos).not.toContain("(örnek)");
    expect(bos).toMatch(/Sonradan tamamlanan\s+4\b/);
  });
});
