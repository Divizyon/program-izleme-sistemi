// Önizleme iş akışının güvenlik kuralları bozulmasın diye (T-0.6).
// onizleme.yml `pull_request_target` ile çalışır ve Vercel token'ını görür; bu
// yüzden PR'ın kodunu runner'a almamalı ve PR'dan gelen metni betiğe
// gömmemelidir. Ayrıntı: dosyanın başındaki açıklama ve CONTRIBUTING.md.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const oku = (ad: string) =>
  readFile(join(process.cwd(), ".github", "workflows", ad), "utf8");

// Yorum satırları açıklama içerir ("npm ci yok" gibi); kurallar koda bakar.
const kod = async (ad: string) =>
  (await oku(ad))
    .split("\n")
    .filter((s) => !/^\s*#/.test(s))
    .join("\n");

describe("onizleme.yml", () => {
  it("taban daldaki iş akışıyla, yalnızca etiketle çalışır", async () => {
    const yml = await oku("onizleme.yml");
    expect(yml).toMatch(/^on:\n {2}pull_request_target:\n/m);
    expect(yml).toMatch(/^ {4}types: \[labeled\]$/m);
    expect(yml).toMatch(/^permissions: \{\}$/m);
    expect(yml).toMatch(/^ {4}environment: vercel-onizleme$/m);
  });

  it("PR'ın kodunu runner'a almaz", async () => {
    const yml = await kod("onizleme.yml");
    for (const yasak of [
      "actions/checkout",
      "npm ci",
      "npm install",
      "vercel pull",
      "vercel build",
      "run:",
    ]) {
      expect(yml, yasak).not.toContain(yasak);
    }
  });

  it("PR'dan gelen metni ifadeyle gömmez", async () => {
    const yml = await kod("onizleme.yml");
    // Yalnızca PR numarası (sayı) ifadeyle kullanılabilir.
    expect(yml).not.toMatch(
      /\$\{\{\s*github\.event\.pull_request\.(?!number\b)/,
    );
    expect(yml).not.toMatch(/\$\{\{\s*github\.head_ref/);
  });

  it("action'ları commit SHA'sına sabitler", async () => {
    const yml = await oku("onizleme.yml");
    const satirlar = yml.split("\n").filter((s) => /^\s*(- )?uses:/.test(s));
    expect(satirlar.length).toBeGreaterThan(0);
    for (const s of satirlar) expect(s).toMatch(/@[0-9a-f]{40}\b/);
  });
});

describe("ci.yml", () => {
  it("secret kullanmaz ve önizlemeyi çağırmaz", async () => {
    const yml = await kod("ci.yml");
    expect(yml).not.toContain("secrets.");
    expect(yml).not.toContain("uses: ./.github/workflows/onizleme.yml");
    expect(yml).not.toContain("pull_request_target");
  });
});
