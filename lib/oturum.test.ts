import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));

const KULLANICI = "11111111-1111-1111-1111-111111111111";

let iddialar: { data: { claims: { sub?: string } } | null } = { data: null };
let roller: { data: unknown; error: unknown } = { data: [], error: null };
const getClaims = vi.fn(async () => iddialar);
const getUser = vi.fn();
const esitlikler: unknown[][] = [];

function zincir(): Record<string, unknown> {
  const z: Record<string, unknown> = {};
  for (const ad of ["schema", "from", "select"]) z[ad] = () => z;
  let eqSayisi = 0;
  z.eq = (...args: unknown[]) => {
    esitlikler.push(args);
    eqSayisi += 1;
    // Sorgu ikinci eq ile biter; sonuç beklenir.
    return eqSayisi === 2 ? Promise.resolve(roller) : z;
  };
  return z;
}

vi.mock("@/lib/supabase/sunucu", () => ({
  sunucuIstemcisi: async () => ({
    ...zincir(),
    auth: { getClaims, getUser },
  }),
}));

const { oturumuOku } = await import("./oturum");

describe("oturumuOku (T-0.14)", () => {
  beforeEach(() => {
    getClaims.mockClear();
    getUser.mockClear();
    esitlikler.length = 0;
    iddialar = { data: null };
    roller = { data: [], error: null };
  });

  it("oturum yoksa null döner ve rol okunmaz", async () => {
    expect(await oturumuOku()).toBeNull();
    expect(esitlikler).toEqual([]);
  });

  it("jetonda kullanıcı (sub) yoksa null döner", async () => {
    iddialar = { data: { claims: {} } };
    expect(await oturumuOku()).toBeNull();
  });

  it("kimliği jetondan alır, rolü user_roles'tan okur", async () => {
    iddialar = { data: { claims: { sub: KULLANICI } } };
    roller = {
      data: [
        { expires_at: null, roles: { app_id: "izleme", key: "direktor" } },
      ],
      error: null,
    };
    expect(await oturumuOku()).toEqual({
      kullaniciId: KULLANICI,
      rol: "direktor",
    });
    expect(esitlikler).toContainEqual(["user_id", KULLANICI]);
  });

  it("rol okunamazsa rol yok sayılır", async () => {
    iddialar = { data: { claims: { sub: KULLANICI } } };
    roller = { data: null, error: { message: "hata" } };
    expect(await oturumuOku()).toEqual({ kullaniciId: KULLANICI, rol: null });
  });

  it("Supabase Auth'a getUser() isteği atmaz", async () => {
    iddialar = { data: { claims: { sub: KULLANICI } } };
    await oturumuOku();
    expect(getClaims).toHaveBeenCalledTimes(1);
    expect(getUser).not.toHaveBeenCalled();
  });
});
