import { beforeEach, describe, expect, it, vi } from "vitest";

// E8-T12 (IZL-US8.3.3): etkinliğin ad listeleri kişi verisidir. Oturumsuz ve
// rolsüz istek 401/403 alır, gövde boş; veri okunmaz, erişim kaydı yazılmaz.
vi.mock("server-only", () => ({}));
const oturum = vi.fn();
const veriOku = vi.fn();
const ekle = vi.fn();
vi.mock("@/lib/oturum", () => ({ oturumuOku: () => oturum() }));
vi.mock("@/features/etkinlikler/ad-listeleri-veri", () => ({
  adListeleriVerisiniOku: (...a: unknown[]) => veriOku(...a),
}));
vi.mock("@/lib/supabase/erisim-kaydi-deposu", () => ({
  erisimKaydiDeposu: { ekle: (...a: unknown[]) => ekle(...a) },
}));

const { GET } = await import("./route");
const istek = () =>
  GET({} as never, { params: Promise.resolve({ id: "12" }) } as never);

describe("GET /etkinlikler/[id]/ad-listeleri · yetki (E8-T12)", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["oturum yok", null, 401],
    [
      "rolü olmayan hesap",
      { kullaniciId: "00000000-0000-4000-8000-000000000001", rol: null },
      403,
    ],
  ])("%s → %i, gövde boş, veri ve kayıt yok", async (_ad, o, kod) => {
    oturum.mockResolvedValue(o);
    const yanit = await istek();
    expect(yanit.status).toBe(kod);
    expect(await yanit.text()).toBe("");
    expect(veriOku).not.toHaveBeenCalled();
    expect(ekle).not.toHaveBeenCalled();
  });
});
