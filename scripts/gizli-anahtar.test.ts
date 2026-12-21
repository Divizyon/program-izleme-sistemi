import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { envDegeri, tara } from "./gizli-anahtar.mjs";

describe("envDegeri", () => {
  it("tırnaklı, tırnaksız ve export'lu satırları okur", () => {
    const metin = [
      "# vercel pull",
      'NEXT_PUBLIC_SUPABASE_URL="https://ornek.supabase.co"',
      'SUPABASE_SECRET_KEY="sb_secret_deneme"',
      "DIGER=deger",
      "export TEK='tek'",
    ].join("\n");
    expect(envDegeri(metin, "SUPABASE_SECRET_KEY")).toBe("sb_secret_deneme");
    expect(envDegeri(metin, "DIGER")).toBe("deger");
    expect(envDegeri(metin, "TEK")).toBe("tek");
  });

  it("yoksa ya da boşsa undefined", () => {
    expect(envDegeri("A=1", "SUPABASE_SECRET_KEY")).toBeUndefined();
    expect(
      envDegeri('SUPABASE_SECRET_KEY=""', "SUPABASE_SECRET_KEY"),
    ).toBeUndefined();
  });
});

describe("tara", () => {
  async function klasor(dosyalar: Record<string, string>) {
    const kok = await mkdtemp(join(tmpdir(), "gizli-"));
    for (const [ad, icerik] of Object.entries(dosyalar)) {
      await mkdir(join(kok, ad, ".."), { recursive: true });
      await writeFile(join(kok, ad), icerik);
    }
    return kok;
  }

  it("temiz pakette bulgu yok", async () => {
    const k = await klasor({ "chunks/a.js": "console.log(1)" });
    expect(await tara([k], "gercek-deger")).toEqual({
      taranan: 1,
      bulunanlar: [],
    });
  });

  it("anahtarın değerini ve izlerini buluyor; değeri sonuca yazmıyor", async () => {
    const k = await klasor({
      "chunks/a.js": 'const x="gercek-deger"',
      "chunks/b.js": "servisIstemcisi()",
    });
    const sonuc = await tara([k], "gercek-deger");
    expect(sonuc.bulunanlar.map((b: { ne: string }) => b.ne).sort()).toEqual([
      '"servisIstemcisi"',
      "SUPABASE_SECRET_KEY değeri",
    ]);
    expect(JSON.stringify(sonuc)).not.toContain("gercek-deger");
  });

  it("birden çok klasörü tarıyor; değer yoksa yalnızca izler", async () => {
    const a = await klasor({ "x.js": "temiz" });
    const b = await klasor({ "y.js": "sb_secret_abc" });
    const sonuc = await tara([a, b], undefined);
    expect(sonuc.taranan).toBe(2);
    expect(sonuc.bulunanlar).toHaveLength(1);
  });
});
