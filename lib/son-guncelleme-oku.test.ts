import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const cagrilar: [string, unknown[]][] = [];
let sonuc: { data: unknown; error: unknown } = { data: null, error: null };

function zincir(): Record<string, unknown> {
  const z: Record<string, unknown> = {};
  for (const ad of ["schema", "from", "select", "eq", "in", "order", "limit"]) {
    z[ad] = (...args: unknown[]) => {
      cagrilar.push([ad, args]);
      return z;
    };
  }
  z.maybeSingle = async () => sonuc;
  return z;
}

vi.mock("@/lib/supabase/sunucu", () => ({
  sunucuIstemcisi: async () => zincir(),
}));

const { sonBasariliGuncellemeyiOku } = await import("./son-guncelleme-oku");

describe("sonBasariliGuncellemeyiOku (T-52.2)", () => {
  beforeEach(() => {
    cagrilar.length = 0;
    sonuc = { data: null, error: null };
  });

  it("ClickUp: yalnızca başarılı ya da kısmi başarılı, saatlik ve gece tam senkronu satırları", async () => {
    sonuc = {
      data: {
        started_at: "2026-12-09T23:05:00Z",
        finished_at: "2026-12-09T23:05:30Z",
        result: "success",
      },
      error: null,
    };
    const bilgi = await sonBasariliGuncellemeyiOku("clickup");
    expect(cagrilar).toContainEqual(["eq", ["source", "clickup"]]);
    expect(cagrilar).toContainEqual(["in", ["result", ["success", "partial"]]]);
    expect(cagrilar).toContainEqual(["in", ["mode", ["hourly", "full"]]]);
    expect(cagrilar).toContainEqual([
      "order",
      ["started_at", { ascending: false }],
    ]);
    expect(bilgi).toMatchObject({
      durum: "var",
      zamanMetni: "10.12.2026 02:05",
      sonuc: "success",
    });
  });

  it("mod süzgeci olmayan kaynakta mode filtresi yok", async () => {
    await sonBasariliGuncellemeyiOku("gunluk");
    expect(
      cagrilar.some(([ad, args]) => ad === "in" && args[0] === "mode"),
    ).toBe(false);
  });

  it("okuma hatasında ekranı kırmıyor: güncelleme kaydı yok", async () => {
    sonuc = { data: null, error: { message: "x" } };
    expect(await sonBasariliGuncellemeyiOku("clickup")).toEqual({
      durum: "yok",
      metin: "Henüz güncelleme kaydı yok",
    });
  });
});
