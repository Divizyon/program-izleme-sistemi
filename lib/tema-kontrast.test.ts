import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { TEMALAR } from "./tema";

// DESIGN_RULES §3.2 ve §5: grafik renkleri dokuz temada da ölçülür. Değerler
// app/globals.css'ten okunur; yeni tema ya da renk bu sınırların altında
// kalırsa test düşer.

const css = readFileSync("app/globals.css", "utf8").replaceAll("\r\n", "\n");
const SERILER = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `chart-${n}`);
const SQUADLAR = [1, 2, 3, 4].map((n) => `squad-${n}`);
/** Etkinlik türleri (lib/etkinlik-turu.ts): Sprint, Toplantı, Ders, Diğer. */
const TURLER = ["chart-1", "tur-toplanti", "tur-ders", "tur-diger"];
/** Takvimde gerçekleşen günün dolgusu: bg-chart-1/30 (TakvimKareleri). */
const KARE_TONU = 0.3;
/** Geniş kutuların tonu (ProgramUrunleriPanosu.css): 60-30-10. */
const KUTU_TONU = 0.2;
/** Sprint sonucu durum rozetlerinin tonu (SprintSonucuGorunumu). */
const ROZET_TONU = 0.3;
/** Ürün kutularında yazı taşıyan en koyu soluk ton (SprintUrunleriPanosu). */
const SOLUK_TON = 0.6;

type Uclu = [number, number, number];

const kanallar = (kod: string): Uclu =>
  [1, 3, 5].map((i) => parseInt(kod.slice(i, i + 2), 16) / 255) as Uclu;
const dogrusal = (kod: string): Uclu =>
  kanallar(kod).map((x) =>
    x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4,
  ) as Uclu;
const parlaklik = ([r, g, b]: Uclu) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function kontrast(a: Uclu, b: Uclu): number {
  const [x, y] = [parlaklik(a), parlaklik(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** color-mix(in srgb, renk oran, zemin) */
function karisim(renk: string, zemin: string, oran: number): string {
  const z = kanallar(zemin);
  return `#${kanallar(renk)
    .map((x, i) =>
      Math.round((x * oran + z[i] * (1 - oran)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}
function oklab([r, g, b]: Uclu): Uclu {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
/** oklch → doğrusal sRGB; ekranın gösteremediği kısım kırpılır. */
function oklch(L: number, C: number, derece: number): Uclu {
  const a = C * Math.cos((derece * Math.PI) / 180);
  const b = C * Math.sin((derece * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((x) => Math.min(1, Math.max(0, x))) as Uclu;
}

function temaRengi(tema: string, ad: string): string {
  const blok = css.match(
    new RegExp(`\\n\\[data-tema="${tema}"\\] \\{([\\s\\S]*?)\\n\\}`),
  )?.[1];
  const kod = blok?.match(new RegExp(`--color-${ad}: (#[0-9a-f]{6});`))?.[1];
  if (!kod) throw new Error(`${tema}: --color-${ad} temada tanımlı değil`);
  return kod;
}

/** Kartı renkli, sayfası ve iç kutuları nötr temalar (DESIGN_RULES §11). */
const NOTR_IC_KUTU = ["asagi", "aotake", "urushi", "gecemavisi"];

/** İç kutunun nötr rengi; koyu temalar kendi değerini yazar. */
function notrRenk(tema: string, ad: "kart" | "dolgu" | "panel"): string {
  const blok =
    css.match(
      new RegExp(`\\nhtml\\[data-tema="${tema}"\\] \\{([\\s\\S]*?)\\n\\}`),
    )?.[1] ?? css;
  const kod = blok.match(new RegExp(`--notr-${ad}: (#[0-9a-f]{6});`))?.[1];
  if (!kod) throw new Error(`${tema}: --notr-${ad} tanımlı değil`);
  return kod;
}

describe("temalar birbirinden ayırt edilir", () => {
  it.each([false, true])("aynı kiptekilerin vurgusu farklı (koyu: %s)", (k) => {
    const grup = TEMALAR.filter((t) => t.koyu === k).map((t) => t.anahtar);
    grup.forEach((a, i) =>
      grup.slice(i + 1).forEach((b) => {
        const [x, y] = [a, b].map((t) =>
          oklab(dogrusal(temaRengi(t, "brand"))),
        );
        const uzaklik = Math.hypot(...x.map((v, j) => v - y[j]));
        expect(uzaklik, `${a} / ${b}`).toBeGreaterThan(0.08);
      }),
    );
  });
});

describe.each(TEMALAR)("$ad temasının grafik renkleri", ({ anahtar, koyu }) => {
  const renk = (ad: string) => temaRengi(anahtar, ad);
  const oran = (a: string, b: string) => kontrast(dogrusal(a), dogrusal(b));
  const zeminler = ["card", "page", "gri-dolgu", "uzerine"].map(renk);

  it("tek serili grafik, olumsuz durum kırmızısıyla karışmaz", () => {
    const [x, y] = [renk("grafik"), "#f52a2a"].map((k) => oklab(dogrusal(k)));
    expect(Math.hypot(...x.map((v, j) => v - y[j]))).toBeGreaterThan(0.1);
  });

  it("vurgu rengi ve üstündeki yazı okunur", () => {
    for (const ad of ["brand", "btn", "kehribar", "sonuc-dolu"])
      expect(renk(ad), `${ad} vurguyla aynı`).toBe(renk("brand"));
    expect(oran(renk("btn-text"), renk("brand"))).toBeGreaterThanOrEqual(4.5);
    for (const zemin of ["card", "gri-dolgu", "menu-secili", "menu-alt-secili"])
      expect(
        oran(renk("vurgu-yazi"), renk(zemin)),
        `vurgu-yazi / ${zemin}`,
      ).toBeGreaterThanOrEqual(4.5);
    for (const zemin of zeminler)
      expect(oran(renk("text-2"), zemin)).toBeGreaterThanOrEqual(4.5);
  });

  it("renk noktası vurguyla aynı; Grafit'te sarı ve her zeminde 3:1", () => {
    if (anahtar !== "grafit") {
      expect(renk("canli")).toBe(renk("brand"));
      return;
    }
    expect(renk("canli")).toBe(renk("grafik"));
    for (const zemin of [...zeminler, renk("kabuk"), renk("menu-secili")])
      expect(oran(renk("canli"), zemin), zemin).toBeGreaterThan(3);
  });

  it("tabloda seçili satır başlıktan ayrılır, yazısı okunur", () => {
    if (!NOTR_IC_KUTU.includes(anahtar)) {
      const satir = renk("uzerine");
      expect(oran(renk("text-2"), satir)).toBeGreaterThanOrEqual(4.5);
      expect(oran(satir, renk("gri-dolgu"))).toBeGreaterThan(1.08);
      return;
    }
    const notr = notrRenk(anahtar, "kart");
    const kanal = (h: string) =>
      [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const [ton, zemin] = [kanal(renk("chart-1")), kanal(notr)];
    const satir =
      "#" +
      ton
        .map((k, i) => Math.round(k * 0.1 + zemin[i] * 0.9))
        .map((k) => k.toString(16).padStart(2, "0"))
        .join("");
    expect(oran(renk("text-2"), satir)).toBeGreaterThanOrEqual(4.5);
    expect(oran(satir, renk("gri-dolgu"))).toBeGreaterThan(1.08);
  });

  it("iç içe kutuların nötr zemininde de en az 3:1", () => {
    if (!NOTR_IC_KUTU.includes(anahtar)) return;
    for (const ad of ["kart", "dolgu", "panel"] as const) {
      const zemin = notrRenk(anahtar, ad);
      expect(oran(renk("text-2"), zemin)).toBeGreaterThanOrEqual(4.5);
      for (const r of [...SERILER, ...SQUADLAR, ...TURLER])
        expect(oran(renk(r), zemin), `${r} / ${zemin}`).toBeGreaterThan(3);
    }
  });

  it("grafik, sekiz seri ve squadlar her zeminde en az 3:1", () => {
    for (const ad of ["grafik", ...SERILER, ...SQUADLAR])
      for (const zemin of zeminler)
        expect(oran(renk(ad), zemin), `${ad} / ${zemin}`).toBeGreaterThan(3);
  });

  it("seri renginin üstündeki yazı en az 4.5:1", () => {
    for (const ad of SERILER) {
      expect(oran(renk("chart-yazi"), renk(ad)), ad).toBeGreaterThan(4.5);
      const soluk = karisim(renk(ad), renk("card"), SOLUK_TON);
      expect(oran(renk("text"), soluk), `${ad} soluk`).toBeGreaterThan(4.5);
    }
  });

  it("geniş kutunun yazısı 4.5:1, soldaki şeridi 3:1", () => {
    for (const ad of SERILER) {
      const kutu = karisim(renk(ad), renk("card"), KUTU_TONU);
      expect(oran(renk("text"), kutu), ad).toBeGreaterThanOrEqual(4.5);
      expect(oran(renk(ad), kutu), `${ad} şeridi`).toBeGreaterThan(3);
    }
  });

  it("sprint sonucu rozetlerinin yazısı en az 4.5:1", () => {
    for (const ad of ["#4faf76", "#ca974c", "#f52a2a"])
      expect(
        oran(renk("text"), karisim(ad, renk("card"), ROZET_TONU)),
        ad,
      ).toBeGreaterThanOrEqual(4.5);
  });

  it("squad-3 üstündeki yazı en az 4.5:1", () => {
    expect(oran(renk("squad-3-yazi"), renk("squad-3"))).toBeGreaterThan(4.5);
  });

  it("dört squad birbirinden ayırt edilir", () => {
    const noktalar = SQUADLAR.map((ad) => oklab(dogrusal(renk(ad))));
    noktalar.forEach((a, i) =>
      noktalar.slice(i + 1).forEach((b, j) => {
        const fark = Math.hypot(...a.map((v, k) => v - b[k]));
        expect(fark, `squad-${i + 1} / squad-${i + j + 2}`).toBeGreaterThan(
          0.095,
        );
      }),
    );
  });

  it("etkinlik türleri gün karesinde okunur ve ayırt edilir", () => {
    const kare = karisim(renk("chart-1"), renk("card"), KARE_TONU);
    for (const ad of TURLER)
      for (const zemin of [...zeminler, kare])
        expect(oran(renk(ad), zemin), `${ad} / ${zemin}`).toBeGreaterThan(3);
    const noktalar = TURLER.map((ad) => oklab(dogrusal(renk(ad))));
    noktalar.forEach((a, i) =>
      noktalar.slice(i + 1).forEach((b, j) => {
        const fark = Math.hypot(...a.map((v, k) => v - b[k]));
        expect(fark, `${TURLER[i]} / ${TURLER[i + j + 1]}`).toBeGreaterThan(
          0.15,
        );
      }),
    );
  });

  it("sekiz seri birbirinden ayırt edilir", () => {
    const noktalar = SERILER.map((ad) => oklab(dogrusal(renk(ad))));
    noktalar.forEach((a, i) =>
      noktalar.slice(i + 1).forEach((b, j) => {
        const fark = Math.hypot(...a.map((x, k) => x - b[k]));
        expect(fark, `chart-${i + 1} / chart-${i + j + 2}`).toBeGreaterThan(
          0.075,
        );
      }),
    );
  });

  it("sekizden sonraki seriler (.seri-ton) her tonda en az 3:1", () => {
    const secici = koyu
      ? '\\n\\[data-mode="gece"\\] \\.seri-ton'
      : "\\n\\.seri-ton";
    const [, L, C] =
      css.match(
        new RegExp(`${secici} \\{\\s*--seri: oklch\\(([\\d.]+) ([\\d.]+) `),
      ) ?? [];
    for (let ton = 0; ton < 360; ton++)
      for (const zemin of zeminler)
        expect(
          kontrast(oklch(Number(L), Number(C), ton), dogrusal(zemin)),
          `ton ${ton} / ${zemin}`,
        ).toBeGreaterThan(3);
  });
});
