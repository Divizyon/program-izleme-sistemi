// Servis anahtarı kilidi (K4, AGENTS.md; güvenlik 5. adımı): service_role
// istemcisi (lib/supabase/servis.ts) yalnızca server-only depo dosyalarından
// kullanılır, secret key yalnızca lib/env.ts'te okunur. ESLint kuralı
// (eslint.config.mjs) yazarken uyarır; bu test aynı kuralı bütün repoda
// denetler ve ESLint kuralının gerçekten çalıştığını da sınar.
import { readFile, readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";

import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const kok = process.cwd();
const ATLA = new Set([
  "node_modules",
  ".next",
  ".git",
  ".vercel",
  "out",
  "build",
  "test-results",
  "playwright-report",
]);
const KOD = /\.(ts|tsx|js|jsx|mjs|cjs)$/;

async function kodDosyalari(klasor = kok): Promise<string[]> {
  const sonuc: string[] = [];
  for (const g of await readdir(klasor, { withFileTypes: true })) {
    if (ATLA.has(g.name)) continue;
    const yol = join(klasor, g.name);
    if (g.isDirectory()) sonuc.push(...(await kodDosyalari(yol)));
    else if (KOD.test(g.name))
      sonuc.push(relative(kok, yol).split(sep).join("/"));
  }
  return sonuc;
}

const izinli = (d: string) =>
  /^lib\/supabase\/[^/]+-deposu\.ts$/.test(d) ||
  /^features\/.+\/depo\.ts$/.test(d);
const testVeyaBetik = (d: string) =>
  /\.test\.tsx?$/.test(d) || d.startsWith("scripts/");

// import/export ... from "x", import("x") ve require("x") kaynaklarını toplar.
const kaynaklar = (metin: string) =>
  [
    ...metin.matchAll(/\bfrom\s+["']([^"']+)["']/g),
    ...metin.matchAll(/\b(?:import|require)\s*\(\s*["']([^"']+)["']/g),
  ].map((m) => m[1]);

const servisMi = (k: string) =>
  /(^|\/)supabase\/servis(\.ts)?$|^\.\/servis(\.ts)?$/.test(k);
const depoMu = (k: string) => /-deposu(\.ts)?$|(^|\/)depo(\.ts)?$/.test(k);
const sunucuyaOzel = (metin: string) =>
  /^import ["']server-only["'];?$/m.test(metin);
const istemciMi = (metin: string) => /^\s*["']use client["'];?/.test(metin);

async function tara() {
  const dosyalar = await kodDosyalari();
  return Promise.all(
    dosyalar.map(async (d) => ({
      d,
      metin: await readFile(join(kok, d), "utf8"),
    })),
  );
}

describe("servis anahtarı kilidi", () => {
  it("service_role istemcisini yalnızca izin listesindeki depo dosyaları kullanır", async () => {
    const kullananlar = (await tara())
      .filter(({ d }) => !testVeyaBetik(d) && d !== "lib/supabase/servis.ts")
      .filter(({ metin }) => kaynaklar(metin).some(servisMi))
      .map(({ d }) => d);
    expect(kullananlar.length).toBeGreaterThan(0);
    expect(kullananlar.filter((d) => !izinli(d))).toEqual([]);
  });

  it("servis.ts ve onu kullanan her dosya server-only", async () => {
    const eksik = (await tara())
      .filter(({ d }) => !testVeyaBetik(d))
      .filter(
        ({ d, metin }) =>
          d === "lib/supabase/servis.ts" || kaynaklar(metin).some(servisMi),
      )
      .filter(({ metin }) => !sunucuyaOzel(metin))
      .map(({ d }) => d);
    expect(eksik).toEqual([]);
  });

  it("istemci bileşenleri servis.ts'i ve depo dosyalarını içe aktarmaz", async () => {
    const ihlal = (await tara())
      .filter(({ metin }) => istemciMi(metin))
      .filter(({ metin }) =>
        kaynaklar(metin).some((k) => servisMi(k) || depoMu(k)),
      )
      .map(({ d }) => d);
    expect(ihlal).toEqual([]);
  });

  it("SUPABASE_SECRET_KEY adı yalnızca env.ts, servis.ts, ESLint kuralı ve betiklerde geçer", async () => {
    const gecen = (await tara())
      .filter(({ metin }) => metin.includes("SUPABASE_SECRET_KEY"))
      .map(({ d }) => d)
      .filter(
        (d) =>
          // eslint.config.mjs adı yalnızca kuralda geçer.
          ![
            "lib/env.ts",
            "lib/supabase/servis.ts",
            "eslint.config.mjs",
          ].includes(d) && !d.startsWith("scripts/"),
      );
    expect(gecen).toEqual([]);
  });
});

describe("ESLint kuralı", () => {
  const eslint = new ESLint({ cwd: kok });
  const ice =
    'import { servisIstemcisi } from "@/lib/supabase/servis";\nexport const x = servisIstemcisi;\n';
  const kurallar = async (metin: string, filePath: string) =>
    (
      await eslint.lintText(metin, { filePath: join(kok, filePath) })
    )[0].messages.map((m) => m.ruleId);

  it("izin listesi dışındaki dosyada servis import'unu reddeder", async () => {
    expect(await kurallar(ice, "features/ornek/veri.ts")).toContain(
      "no-restricted-imports",
    );
    expect(await kurallar(ice, "app/ornek/page.tsx")).toContain(
      "no-restricted-imports",
    );
    expect(
      await kurallar(
        'import { servisIstemcisi } from "./servis";\nexport const x = servisIstemcisi;\n',
        "lib/supabase/ornek.ts",
      ),
    ).toContain("no-restricted-imports");
  }, 60_000);

  it("izin listesindeki depo dosyasında servis import'una izin verir", async () => {
    expect(await kurallar(ice, "lib/supabase/ornek-deposu.ts")).not.toContain(
      "no-restricted-imports",
    );
    expect(await kurallar(ice, "features/ornek/depo.ts")).not.toContain(
      "no-restricted-imports",
    );
  }, 60_000);

  it("secret key'in env.ts dışında okunmasını reddeder", async () => {
    const metin = "export const k = process.env.SUPABASE_SECRET_KEY;\n";
    expect(await kurallar(metin, "lib/ornek.ts")).toContain(
      "no-restricted-properties",
    );
    expect(await kurallar(metin, "lib/env.ts")).not.toContain(
      "no-restricted-properties",
    );
  }, 60_000);
});
