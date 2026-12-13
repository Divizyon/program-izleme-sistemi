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
