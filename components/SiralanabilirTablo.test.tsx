import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ORTAK_FILTRE_VARSAYILAN } from "@/lib/ortak-filtre";

import { GizliFiltreAlanlari } from "./GizliFiltreAlanlari";
import {
  SiralanabilirTablo,
  type SiralanabilirSatir,
} from "./SiralanabilirTablo";

const adres = vi.hoisted(() => ({ sorgu: new URLSearchParams() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => adres.sorgu }));

beforeEach(() => {
  adres.sorgu = new URLSearchParams();
});

// Ekranın kendi sırası: a, b, c, d. c ve a aynı oranda; c'nin devamsızı fazla.
const SATIRLAR: SiralanabilirSatir[] = [
  {
    anahtar: "a",
    devam: { oran: 60, devamsiz: 1 },
    satir: (
      <tr>
        <td>a</td>
      </tr>
    ),
  },
  {
    anahtar: "b",
    devam: { oran: 90, devamsiz: 0 },
    satir: (
      <tr>
        <td>b</td>
      </tr>
    ),
  },
  {
    anahtar: "c",
    devam: { oran: 60, devamsiz: 3 },
    satir: (
      <tr>
        <td>c</td>
      </tr>
    ),
  },
  {
    anahtar: "d",
    devam: { oran: null, devamsiz: 0 },
    satir: (
      <tr>
        <td>d</td>
      </tr>
    ),
  },
];

function sira(): string[] {
  const html = renderToStaticMarkup(
    <SiralanabilirTablo
      filtre={ORTAK_FILTRE_VARSAYILAN}
      baslik={<thead />}
      satirlar={SATIRLAR}
    />,
  );
  return [...html.matchAll(/<td>(\w)<\/td>/g)].map((m) => m[1]);
}

describe("SiralanabilirTablo (T-0.16)", () => {
  it("sıralama yoksa gelen sıra", () => {
    expect(sira()).toEqual(["a", "b", "c", "d"]);
  });

  it("adresteki sıralamaya göre tarayıcıda dizer (T-29.1 kuralları)", () => {
    adres.sorgu = new URLSearchParams("sirala=devam");
    expect(sira()).toEqual(["c", "a", "b", "d"]);
    adres.sorgu = new URLSearchParams("sirala=devam&yon=azalan");
    expect(sira()).toEqual(["b", "c", "a", "d"]);
  });

  it("bilinmeyen sıralama alanı yok sayılır", () => {
    adres.sorgu = new URLSearchParams("sirala=parola");
    expect(sira()).toEqual(["a", "b", "c", "d"]);
  });
});

describe("GizliFiltreAlanlari (T-0.16)", () => {
  it("formda olmayan filtreleri ve güncel sıralamayı taşır", () => {
    adres.sorgu = new URLSearchParams("devam=kritik&sirala=devam&yon=azalan");
    const html = renderToStaticMarkup(
      <GizliFiltreAlanlari
        filtre={{ ...ORTAK_FILTRE_VARSAYILAN, devamFiltresi: true }}
      />,
    );
    expect(html).toBe(
      '<input type="hidden" name="devam" value="kritik"/>' +
        '<input type="hidden" name="sirala" value="devam"/>' +
        '<input type="hidden" name="yon" value="azalan"/>',
    );
  });
});
