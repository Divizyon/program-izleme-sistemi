import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const cagrilar: [string, unknown[]][] = [];
let sonuc: { data: unknown; error: unknown } = { data: null, error: null };

function zincir(): Record<string, unknown> {
  const z: Record<string, unknown> = {};
  for (const ad of ["schema", "from", "select", "eq"]) {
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

const { ADI_GIRILMEMIS, adSoyad, kullaniciAdiniOku } =
  await import("./kullanici-adi-oku");

describe("kullaniciAdiniOku (E9-T05)", () => {
  beforeEach(() => {
    cagrilar.length = 0;
    sonuc = { data: null, error: null };
  });

  it("ortak.users'tan oturumdaki kimlikle name + surname okur", async () => {
    sonuc = { data: { name: "Ayşe", surname: "Yılmaz" }, error: null };
    expect(await kullaniciAdiniOku("k-1")).toBe("Ayşe Yılmaz");
    expect(cagrilar).toEqual([
      ["schema", ["ortak"]],
      ["from", ["users"]],
      ["select", ["name, surname"]],
      ["eq", ["id", "k-1"]],
    ]);
  });

  it("satır yoksa ya da hata varsa null", async () => {
    expect(await kullaniciAdiniOku("k-1")).toBeNull();
    sonuc = { data: null, error: { message: "x" } };
    expect(await kullaniciAdiniOku("k-1")).toBeNull();
  });

  it("satır var ama ad boşsa 'Adı girilmemiş kişi' (dosya yine üretilir)", async () => {
    sonuc = { data: { name: " ", surname: null }, error: null };
    expect(await kullaniciAdiniOku("k-1")).toBe(ADI_GIRILMEMIS);
  });
});

describe("adSoyad", () => {
  it("boşlukları kırpar; ikisi de boşsa null", () => {
    expect(adSoyad({ name: " Ali ", surname: "" })).toBe("Ali");
    expect(adSoyad({ name: "", surname: null })).toBeNull();
  });
});
