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

// Fonksiyon veritabanında yokken eski okuma (user_roles) çalışır.
const kabuguOku = vi.fn<() => Promise<unknown>>(async () => undefined);
vi.mock("@/lib/supabase/kabuk", () => ({ kabuguOku: () => kabuguOku() }));

const { oturumuOku } = await import("./oturum");
const { EKRANLAR, erisimDurumu } = await import("./yetki");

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

  it("kabuk okunduysa rol ondan gelir; süresi dolan rol sayılmaz", async () => {
    iddialar = { data: { claims: { sub: KULLANICI } } };
    kabuguOku.mockResolvedValueOnce({
      roller: [{ key: "direktor", expires_at: null }],
    });
    expect((await oturumuOku())?.rol).toBe("direktor");
    kabuguOku.mockResolvedValueOnce({
      roller: [{ key: "direktor", expires_at: "2020-01-01T00:00:00Z" }],
    });
    expect((await oturumuOku())?.rol).toBeNull();
    expect(esitlikler).toEqual([]);
  });

  it("kabuk hata verirse rol yok sayılır; eski okumaya dönülmez", async () => {
    iddialar = { data: { claims: { sub: KULLANICI } } };
    kabuguOku.mockRejectedValueOnce(new Error("zaman aşımı"));
    expect(await oturumuOku()).toEqual({ kullaniciId: KULLANICI, rol: null });
    expect(esitlikler).toEqual([]);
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
  // E5-T09 koşul 3: Direktörlük kullanıcısının ürüne erişimi kaldırılınca kişi
  // düzeyi sonuçlara erişimi de sona erer. Rol her istekte veritabanından
  // okunduğu için kaldırılan rol bir sonraki istekte görünmez.
  describe("ürüne erişimi kaldırılan kullanıcı (E5-T09, koşul 3)", () => {
    const KISI_DUZEYI_EKRANLAR = [
      "degerlendirme_360",
      "ekip_360_detayi",
      "katilimci_detayi",
      "katilimci_listesi",
      "erisim_kayitlari",
    ] as const;
    const direktorSatiri = {
      expires_at: null,
      roles: { app_id: "izleme", key: "direktor" },
    };

    it("rol varken kişi düzeyi ekranlar açık, rol kaldırılınca sonraki istekte 403", async () => {
      iddialar = { data: { claims: { sub: KULLANICI } } };

      roller = { data: [direktorSatiri], error: null };
      const once = await oturumuOku();
      for (const ekran of KISI_DUZEYI_EKRANLAR) {
        expect(erisimDurumu(once, EKRANLAR[ekran].adres), ekran).toBe(200);
      }

      // Oturum (jeton) aynı kalır; yalnızca user_roles satırı silinir.
      roller = { data: [], error: null };
      const sonra = await oturumuOku();
      expect(sonra).toEqual({ kullaniciId: KULLANICI, rol: null });
      for (const ekran of KISI_DUZEYI_EKRANLAR) {
        expect(erisimDurumu(sonra, EKRANLAR[ekran].adres), ekran).toBe(403);
      }
    });

    it("süresi dolan rol de kişi düzeyi ekranları kapatır", async () => {
      iddialar = { data: { claims: { sub: KULLANICI } } };
      roller = {
        data: [{ ...direktorSatiri, expires_at: "2020-01-01T00:00:00Z" }],
        error: null,
      };
      const oturum = await oturumuOku();
      expect(oturum?.rol).toBeNull();
      for (const ekran of KISI_DUZEYI_EKRANLAR) {
        expect(erisimDurumu(oturum, EKRANLAR[ekran].adres), ekran).toBe(403);
      }
    });

    it("oturum yoksa (bağlantı paylaşılsa da) kişi düzeyi ekranlar 401", async () => {
      iddialar = { data: null };
      const oturum = await oturumuOku();
      for (const ekran of KISI_DUZEYI_EKRANLAR) {
        expect(erisimDurumu(oturum, EKRANLAR[ekran].adres), ekran).toBe(401);
      }
    });
  });
});
