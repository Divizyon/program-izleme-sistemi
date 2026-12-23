import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

let yanit: { data: unknown; error: { code?: string; message: string } | null };
const cagrilar: string[] = [];
let sub: string | undefined = "u1";
let getIle = false;

vi.mock("@/lib/supabase/sunucu", () => ({
  sunucuIstemcisi: async () => ({
    auth: { getClaims: async () => ({ data: { claims: { sub } } }) },
    schema: () => ({
      rpc: async (ad: string, _p?: unknown, secenek?: { get?: boolean }) => {
        cagrilar.push(ad);
        if (ad === "ekran_kabugu") getIle = secenek?.get === true;
        return ad === "ekran_kabugu" ? yanit : { data: true, error: null };
      },
    }),
  }),
}));

async function yukle() {
  vi.resetModules();
  return import("./kabuk");
}

describe("izlemeIzniVar", () => {
  beforeEach(() => {
    cagrilar.length = 0;
    sub = "u1";
  });

  it("izin kabuktaki listeden gelir; ayrı istek gitmez", async () => {
    yanit = { data: { izinler: ["alerts:read"] }, error: null };
    const { izlemeIzniVar } = await yukle();
    expect(await izlemeIzniVar("alerts")).toBe(true);
    expect(await izlemeIzniVar("alerts", "update")).toBe(false);
    expect(cagrilar).not.toContain("has_permission");
    // Yalnız GET'te istemci anlık hatayı yeniden dener.
    expect(getIle).toBe(true);
  });

  it("fonksiyon yoksa has_permission'a döner ve hemen yeniden sormaz", async () => {
    yanit = { data: null, error: { code: "PGRST202", message: "yok" } };
    const { izlemeIzniVar } = await yukle();
    expect(await izlemeIzniVar("alerts")).toBe(true);
    expect(await izlemeIzniVar("alerts")).toBe(true);
    expect(cagrilar).toEqual([
      "ekran_kabugu",
      "has_permission",
      "has_permission",
    ]);
  });

  it("başka hatada izin verilmez, hata fırlatılır", async () => {
    yanit = { data: null, error: { code: "57014", message: "zaman aşımı" } };
    const { izlemeIzniVar } = await yukle();
    await expect(izlemeIzniVar("alerts")).rejects.toThrow("zaman aşımı");
    expect(cagrilar).toEqual(["ekran_kabugu"]);
  });

  it("oturum yoksa ya da kabuk boşsa izin yok", async () => {
    yanit = { data: null, error: null };
    const { izlemeIzniVar } = await yukle();
    expect(await izlemeIzniVar("alerts")).toBe(false);
    sub = undefined;
    expect(await izlemeIzniVar("alerts")).toBe(false);
  });
});
