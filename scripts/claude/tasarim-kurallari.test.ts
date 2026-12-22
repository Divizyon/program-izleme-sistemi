import { describe, expect, it } from "vitest";

import { denetle, hookCalistir, kapsamdaMi } from "./tasarim-kurallari.mjs";

const kurallar = (metin: string, yol = "features/x/A.tsx") =>
  denetle(metin, yol).map((b) => `${b.seviye}:${b.kural}`);

describe("kapsamdaMi", () => {
  it("yalnız ekran klasörlerindeki kaynak dosyaları alır", () => {
    expect(kapsamdaMi("features/ekip/Ekran.tsx")).toBe(true);
    expect(kapsamdaMi("components/Kart.tsx")).toBe(true);
    expect(kapsamdaMi("app/katilim/page.tsx")).toBe(true);
    expect(kapsamdaMi("lib/tarih.ts")).toBe(false);
    expect(kapsamdaMi("features/ekip/Ekran.test.tsx")).toBe(false);
    expect(kapsamdaMi("app/globals.css")).toBe(false);
    expect(kapsamdaMi("features/ekip/notlar.md")).toBe(false);
  });
});

describe("denetle · hatalar", () => {
  it.each([
    ['<div className="bg-[#fab758]" />', ["hata:ham-renk", "hata:keyfi-deger"]],
    ['const r = "rgba(0,0,0,.2)";', ["hata:ham-renk"]],
    ['<p className="text-[13px]" />', ["hata:keyfi-deger"]],
    [
      '<p className="hover:bg-red-500 text-white" />',
      ["hata:hazir-palet", "hata:hazir-palet"],
    ],
    [
      '<div className="rounded-4xl md:rounded-t-5xl" />',
      ["hata:kose", "hata:kose"],
    ],
    [
      '<section className="rounded-2xl" /><li className="rounded-xl" />',
      ["hata:kose", "hata:kose"],
    ],
    ['<button className="h-10 rounded-full px-4" />', ["hata:kose"]],
    ['<tr className="hover:bg-buz/20" />', ["hata:buz-tonu"]],
    ['<rect className="group-hover/gun:fill-buz/20" />', ["hata:buz-tonu"]],
    ['<div className="animate-belir" />', ["hata:hareket-azaltma"]],
    ['<i className="hover:animate-spin" />', ["hata:hareket-azaltma"]],
    ['<i className="motion-reduce:animate-pulse" />', ["hata:hareket-azaltma"]],
    ['<div className="transition-[width_2s]" />', ["hata:keyfi-deger"]],
    ['<div className="duration-[250ms]" />', ["hata:keyfi-deger"]],
    ['<a className="focus-visible:outline-none" />', ["hata:odak-halkasi"]],
    ['<div className="dark:bg-card" />', ["hata:dark-varyanti"]],
    [
      '<p className="text-sm md:text-lg" />',
      ["hata:yazi-boyutu", "hata:yazi-boyutu"],
    ],
    ['<a className="text-primary" />', ["hata:yazi-rengi"]],
    ['<text className="text-chart-3" />', ["hata:yazi-rengi"]],
  ])("%s", (metin, beklenen) => {
    expect(kurallar(metin)).toEqual(beklenen);
  });
});

describe("denetle · temiz kod", () => {
  it.each([
    '<button className="inline-flex h-8 rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover" />',
    '<div className="rounded-md border border-border bg-card p-4 shadow-card" />',
    '<dl className="grid grid-cols-[max-content_1fr] gap-2" />',
    // 2.0: köşe 5px, nokta ve madde işareti tam yuvarlak, işe göre adlı renkler
    '<section className="rounded-md shadow-card" /><th className="first:rounded-s-md" />',
    '<dt className="before:size-1.5 before:rounded-full before:bg-baslik-cizgi" />',
    '<span className="size-2 rounded-full bg-success" />',
    '<tr className="hover:bg-uzerine" /><span className="bg-etiket-zemin" />',
    '<div className="before:from-buz/5 before:to-buz/25" />',
    '<a className="transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px motion-reduce:transition-none" />',
    '<li className="motion-safe:animate-belir md:motion-safe:animate-spin animate-none" />',
    '<a className="group-data-[dar=true]/yan:px-0 md:group-data-[dar=true]/yan:sr-only" />',
    '<div data-[state=open]:bg-muted className="text-foreground underline decoration-primary" />',
    "// divizyon-veri#135 görünümü",
    'const metin = "PR #135 ve #2041";',
    "<div style={{ width: `${oran}%` }} />",
    '<path className="stroke-chart-1 fill-foreground" />',
  ])("%s", (metin) => {
    expect(kurallar(metin)).toEqual([]);
  });

  it("CSS dosyasında yalnız ham renk aranır", () => {
    expect(
      kurallar(".a { color: #fff; } .rounded-full {}", "app/x/a.css"),
    ).toEqual(["hata:ham-renk"]);
  });

  it("yoksay yorumu satırı ve altını atlar", () => {
    expect(
      kurallar(
        '{/* tasarim-kurallari-yoksay: logo kendi rengini taşır */}\n<img className="bg-[#000]" />',
      ),
    ).toEqual([]);
  });
});

describe("denetle · uyarılar", () => {
  it("durum rengini yazıda uyarır, ikon eşlemesinde uyarmaz", () => {
    expect(kurallar('<p className="text-warning">Geç</p>')).toEqual([
      "uyari:durum-rengi-yazi",
    ]);
    expect(kurallar('const IKON = {\n  warning: "text-warning",\n};')).toEqual(
      [],
    );
  });

  it("aria-label'sız ikon butonu uyarır", () => {
    expect(
      kurallar(
        '<button\n  className="size-9"\n  onClick={() => a()}\n>☀</button>',
      ),
    ).toEqual(["uyari:ikon-buton-etiketi"]);
    expect(
      kurallar('<button className="size-9" aria-label="Gece modu">☾</button>'),
    ).toEqual([]);
  });

  it("ortak tanımın elle yazılmasını uyarır, tanım dosyasında uyarmaz", () => {
    const elle =
      '<button className="h-10 bg-secili px-4 text-secili-yazi" />\n<div className="kart border border-border bg-card p-5 shadow-card motion-safe:animate-belir" />\n<h2 className="flex before:h-5 before:w-1 before:bg-baslik-cizgi" />';
    expect(kurallar(elle)).toEqual([
      "uyari:ortak-tanim",
      "uyari:ortak-tanim",
      "uyari:ortak-tanim",
    ]);
    expect(denetle(elle, "components/gorunum.ts")).toEqual([]);
    expect(
      kurallar("<button className={`${DUGME_BIRINCIL} group/goster`} />"),
    ).toEqual([]);
  });

  it("satır içi stilde görsel değeri uyarır", () => {
    expect(kurallar("<p style={{ color: renk }} />")).toEqual([
      "uyari:satir-ici-stil",
    ]);
  });
});

describe("hookCalistir", () => {
  const kok = "/repo";

  it("hata varsa Claude'a düzeltme geri bildirimi verir", () => {
    const cikti = hookCalistir(
      { tool_input: { file_path: "/repo/features/x/A.tsx" } },
      kok,
      () => '<div className="bg-[#fab758]" />',
    );
    expect(cikti).toMatchObject({ decision: "block" });
    expect(JSON.stringify(cikti)).toContain("features/x/A.tsx:1");
  });

  it("yalnız uyarı varsa bilgi olarak ekler", () => {
    const cikti = hookCalistir(
      { tool_input: { file_path: "/repo/features/x/A.tsx" } },
      kok,
      () => '<p className="text-warning" />',
    );
    expect(cikti).toMatchObject({
      hookSpecificOutput: { hookEventName: "PostToolUse" },
    });
  });

  it("temiz dosyada ve kapsam dışında sessiz kalır", () => {
    const oku = () => '<div className="bg-card" />';
    expect(
      hookCalistir(
        { tool_input: { file_path: "/repo/features/x/A.tsx" } },
        kok,
        oku,
      ),
    ).toBeNull();
    expect(
      hookCalistir(
        { tool_input: { file_path: "/repo/lib/a.ts" } },
        kok,
        () => "#fab758",
      ),
    ).toBeNull();
    expect(
      hookCalistir(
        { tool_input: { file_path: "/baska/features/a.tsx" } },
        kok,
        () => "#fab758",
      ),
    ).toBeNull();
    expect(hookCalistir({}, kok, oku)).toBeNull();
  });
});
