import { beforeEach, describe, expect, it, vi } from "vitest";

// E8-T09: ay sonu rotası yalnız CRON_SECRET'la çalışır; anahtarsız ya da
// yanlış anahtarlı istek 401 alır ve hiçbir şey okunmaz/yazılmaz.
vi.mock("server-only", () => ({}));
const yap = vi.fn();
const env = vi.fn();
vi.mock("@/features/direktorluk-ozeti/depo", () => ({
  aySonuKaydiniYap: (...a: unknown[]) => yap(...a),
}));
vi.mock("@/lib/env", () => ({ getServerEnv: () => env() }));

const { GET } = await import("./route");
const ANAHTAR = "test-anahtari-0123456789";
const istek = (baslik?: string) =>
  GET(
    new Request("http://localhost/api/ay-sonu", {
      headers: baslik ? { authorization: baslik } : {},
    }),
  );

describe("GET /api/ay-sonu · yetki (E8-T09)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    env.mockReturnValue({ CRON_SECRET: ANAHTAR });
    yap.mockResolvedValue({ yazilan: [] });
  });

  it.each([
    ["başlık yok", undefined],
    ["yanlış anahtar", "Bearer baska-anahtar-0123456789"],
    ["Bearer'sız anahtar", ANAHTAR],
  ])("%s → 401, iş çalışmaz", async (_ad, baslik) => {
    const yanit = await istek(baslik);
    expect(yanit.status).toBe(401);
    expect(yap).not.toHaveBeenCalled();
  });

  it("CRON_SECRET tanımlı değilse her istek 401", async () => {
    env.mockReturnValue({});
    const yanit = await istek("Bearer undefined");
    expect(yanit.status).toBe(401);
    expect(yap).not.toHaveBeenCalled();
  });

  it("doğru anahtar → iş çalışır, sonuç döner", async () => {
    yap.mockResolvedValue({
      yazilan: [{ month: "2026-11-01", metric_key: "katilim_devam" }],
    });
    const yanit = await istek(`Bearer ${ANAHTAR}`);
    expect(yanit.status).toBe(200);
    expect(await yanit.json()).toEqual({
      yazilan: [{ month: "2026-11-01", metric_key: "katilim_devam" }],
    });
  });

  it("iş hata verirse 500, ayrıntı yanıtta yok", async () => {
    yap.mockRejectedValue(new Error("gizli ayrıntı"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const yanit = await istek(`Bearer ${ANAHTAR}`);
    expect(yanit.status).toBe(500);
    expect(JSON.stringify(await yanit.json())).not.toContain("gizli");
  });
});
