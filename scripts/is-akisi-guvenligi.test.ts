// Önizleme ve CI iş akışlarının güvenlik kuralları bozulmasın diye (T-0.6;
// Selçuk, 12 Aralık): önizleme yalnızca elle başlatılan birleşik önizlemeyle
// açılır, Vercel secret'ları `onizleme` ortamındadır, PR'ların kodu token
// ortamdayken çalışmaz ve PR'larda çalışan CI secret kullanmaz.
import { access, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const klasor = join(process.cwd(), ".github", "workflows");
const oku = (ad: string) => readFile(join(klasor, ad), "utf8");

// Yorum satırları açıklama içerir; kurallar koda bakar.
const kod = async (ad: string) =>
  (await oku(ad))
    .split("\n")
    .filter((s) => !/^\s*#/.test(s))
    .join("\n");

// Bir iş akışını adımlarına böler: her adım `- name:` ya da `- uses:` ile başlar.
const adimlar = (yml: string) =>
  yml.split(/\n(?= {6}- (?:name|uses):)/).slice(1);

describe("önizleme yolu", () => {
  it("PR'larda önizleme açan iş akışı yok", async () => {
    await expect(access(join(klasor, "onizleme.yml"))).rejects.toThrow();
    for (const ad of await readdir(klasor)) {
      const yml = await kod(ad);
      if (!yml.includes("VERCEL_TOKEN")) continue;
      expect(yml, ad).not.toMatch(/^ {2}pull_request(_target)?:/m);
      expect(yml, ad).not.toMatch(/^on:\s*\[?.*pull_request/m);
    }
  });
});

describe("birlesik-onizleme.yml", () => {
  it("elle başlar ve secret'ları onizleme ortamından alır", async () => {
    const yml = await kod("birlesik-onizleme.yml");
    expect(yml).toMatch(/^on:\n {2}workflow_dispatch:/m);
    expect(yml).toMatch(/^ {4}environment: onizleme$/m);
  });

  it("token'ı yalnızca vercel pull ve vercel deploy adımlarına verir", async () => {
    const yml = await kod("birlesik-onizleme.yml");
    const isDuzeyi = yml.slice(0, yml.indexOf("    steps:"));
    expect(isDuzeyi).not.toContain("VERCEL_TOKEN");
    for (const adim of adimlar(yml)) {
      if (!adim.includes("secrets.VERCEL_TOKEN }}")) continue;
      expect(adim).toMatch(/vercel (pull|deploy) /);
      expect(adim).not.toMatch(/npm |vercel build|typecheck/);
    }
  });

  it("yalnızca onaylı PR'ları alır", async () => {
    const yml = await kod("birlesik-onizleme.yml");
    expect(yml).toContain("listReviews");
    expect(yml).toContain("r.commit_id !== pr.head.sha");
  });

  it("girdiyi run'a ifadeyle gömmez, action'ları SHA'ya sabitler", async () => {
    const yml = await kod("birlesik-onizleme.yml");
    for (const adim of adimlar(yml)) {
      const run = adim.split(/\n {8}run: /)[1] ?? "";
      expect(run).not.toMatch(/\$\{\{/);
    }
    const uses = yml.split("\n").filter((s) => /^\s*(- )?uses:/.test(s));
    expect(uses.length).toBeGreaterThan(0);
    for (const s of uses) expect(s).toMatch(/@[0-9a-f]{40}\b/);
  });
});

describe("ci.yml", () => {
  it("secret kullanmaz", async () => {
    const yml = await kod("ci.yml");
    expect(yml).not.toContain("secrets.");
    expect(yml).not.toContain("pull_request_target");
  });
});

// Güvenlik 3. adımı (Selçuk, 13 Aralık): Scorecard en az yetkiyle çalışır,
// secret kullanmaz; CODEOWNERS'ta servis anahtarı kilidi ve dosyanın kendisi
// yalnızca Tech Lead'e aittir.
describe("scorecard.yml", () => {
  it("en az yetkiyle başlar, secret kullanmaz, action'ları SHA'ya sabitler", async () => {
    const yml = await kod("scorecard.yml");
    expect(yml).toMatch(/^permissions: \{\}$/m);
    expect(yml).not.toContain("secrets.");
    expect(yml).not.toContain("pull_request");
    expect(yml).toMatch(/publish_results: false/);
    const uses = yml.split("\n").filter((s) => /^\s*(- )?uses:/.test(s));
    expect(uses.length).toBeGreaterThan(0);
    for (const s of uses) expect(s).toMatch(/@[0-9a-f]{40}\b/);
  });
});

describe("CODEOWNERS", () => {
  const yalnizTL = [
    "/lib/supabase/*-deposu.ts",
    "/features/**/depo.ts",
    "/lib/supabase/servis.ts",
    "/lib/env.ts",
    "/eslint.config.mjs",
    "/scripts/servis-anahtari.test.ts",
    "/.github/CODEOWNERS",
  ];

  it("servis anahtarı kilidi ve dosyanın kendisi yalnızca Tech Lead'e ait, /.github/ satırının altında", async () => {
    const satirlar = (
      await readFile(join(process.cwd(), ".github", "CODEOWNERS"), "utf8")
    )
      .split("\n")
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith("#"));
    const github = satirlar.findIndex((s) => s.startsWith("/.github/ "));
    expect(github).toBeGreaterThanOrEqual(0);
    for (const yol of yalnizTL) {
      const i = satirlar.findIndex((s) => s.split(/\s+/)[0] === yol);
      expect(i, yol).toBeGreaterThan(github);
      expect(satirlar[i], yol).toBe(`${yol} @selcukdinc`);
    }
  });
});

// Güvenlik 2. adımı (Selçuk, 13 Aralık): bütün iş akışları yetkisiz başlar,
// action'lar SHA'ya, npm paketleri tam sürüme sabittir; checkout kimlik
// bilgisini diskte bırakmaz.
describe("bütün iş akışları", () => {
  it("permissions: {} ile başlar ve action'ları SHA'ya sabitler", async () => {
    for (const ad of await readdir(klasor)) {
      const yml = await kod(ad);
      expect(yml, ad).toMatch(/^permissions: \{\}$/m);
      const uses = yml.split("\n").filter((s) => /^\s*(- )?uses:/.test(s));
      for (const s of uses) expect(s, ad).toMatch(/@[0-9a-f]{40}\b/);
    }
  });

  it("checkout adımları persist-credentials: false kullanır", async () => {
    for (const ad of await readdir(klasor)) {
      for (const adim of adimlar(await kod(ad))) {
        if (!adim.includes("actions/checkout@")) continue;
        expect(adim, ad).toMatch(/persist-credentials: false/);
      }
    }
  });

  it("genel npm paketlerini tam sürümle kurar", async () => {
    for (const ad of await readdir(klasor)) {
      const kurulumlar = (await kod(ad)).match(
        /npm (?:install|i) (?:--global|-g) \S+/g,
      );
      for (const k of kurulumlar ?? [])
        expect(k, ad).toMatch(/@\d+\.\d+\.\d+$/);
    }
  });
});

describe("kaynak-dal.yml", () => {
  it("main'e açılan PR'da yalnızca bu reponun dev dalını kabul eder, etiket istisnası yok", async () => {
    const yml = await kod("kaynak-dal.yml");
    expect(yml).toMatch(/^ {4}branches: \[main\]$/m);
    expect(yml).toMatch(/^ {4}name: Kaynak dal$/m);
    expect(yml).toContain('[ "$KAYNAK" != "dev" ]');
    expect(yml).toContain('[ "$KAYNAK_REPO" != "$REPO" ]');
    expect(yml).not.toMatch(/label/i);
  });
});

describe("bagimlilik-incelemesi.yml", () => {
  it("PR'larda high ve üstü açıkta kırmızı olur", async () => {
    const yml = await kod("bagimlilik-incelemesi.yml");
    expect(yml).toMatch(/^ {2}pull_request:/m);
    expect(yml).toContain("actions/dependency-review-action@");
    expect(yml).toMatch(/fail-on-severity: high/);
  });
});
