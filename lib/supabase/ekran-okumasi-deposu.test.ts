import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/sunucu", () => ({}));

let yanit: { data: unknown; error: { code?: string; message: string } | null };
const rpc = vi.fn(async (ad: string) => {
  void ad;
  return yanit;
});
vi.mock("@/lib/supabase/servis", () => ({
  servisIstemcisi: () => ({ schema: () => ({ rpc }) }),
}));

describe("ekranOkumasi", () => {
  beforeEach(() => {
    vi.resetModules();
    rpc.mockClear();
  });

  it("satırları görünüm adıyla döner", async () => {
    yanit = { data: { pizle_360_v1: [{ a: 1 }] }, error: null };
    const { ekranOkumasi } = await import("./ekran-okumasi-deposu");
    expect(await ekranOkumasi("degerlendirme_ekrani")).toEqual({
      pizle_360_v1: [{ a: 1 }],
    });
  });

  it("fonksiyon yoksa undefined döner ve yalnız o fonksiyon bir süre sorulmaz", async () => {
    yanit = { data: null, error: { code: "PGRST202", message: "yok" } };
    const { ekranOkumasi } = await import("./ekran-okumasi-deposu");
    expect(await ekranOkumasi("talep_ekrani")).toBeUndefined();
    expect(await ekranOkumasi("talep_ekrani")).toBeUndefined();
    await ekranOkumasi("degerlendirme_ekrani");
    expect(rpc.mock.calls.map(([ad]) => ad)).toEqual([
      "talep_ekrani",
      "degerlendirme_ekrani",
    ]);
  });

  it("başka hatada fırlatır; eksik veriyle devam etmez", async () => {
    yanit = { data: null, error: { code: "57014", message: "zaman aşımı" } };
    const { ekranOkumasi } = await import("./ekran-okumasi-deposu");
    await expect(ekranOkumasi("talep_ekrani")).rejects.toThrow("zaman aşımı");
  });
});
