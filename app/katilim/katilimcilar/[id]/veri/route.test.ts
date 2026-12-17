import { beforeEach, describe, expect, it, vi } from "vitest";

// E8-T12 (IZL-US8.3.3): kişi düzeyi uç yalnız Direktörlüğe açık. Oturumsuz
// ve rolsüz istek 401/403 alır; veri okunmaz, erişim kaydı yazılmaz, yanıtta
// kişi verisi yok. Sentetik veri.
vi.mock("server-only", () => ({}));
const oturum = vi.fn();
const veriOku = vi.fn();
const ekle = vi.fn();
vi.mock("@/lib/oturum", () => ({ oturumuOku: () => oturum() }));
vi.mock("@/features/katilimci-detayi/veri", () => ({
  detayVerisiniOku: (...a: unknown[]) => veriOku(...a),
}));
vi.mock("@/lib/supabase/erisim-kaydi-deposu", () => ({
  erisimKaydiDeposu: { ekle: (...a: unknown[]) => ekle(...a) },
}));

const { GET } = await import("./route");
const KISI = "00000000-0000-4000-8000-000000000001";
const istek = () =>
  GET({} as never, { params: Promise.resolve({ id: KISI }) } as never);

describe("GET /katilim/katilimcilar/[id]/veri · yetki (E8-T12)", () => {
  beforeEach(() => vi.clearAllMocks());

  it.each([
    ["oturum yok", null, 401],
    ["rolü olmayan hesap", { kullaniciId: KISI, rol: null }, 403],
  ])("%s → %i, veri okunmaz ve kayıt yazılmaz", async (_ad, o, kod) => {
    oturum.mockResolvedValue(o);
    const yanit = await istek();
    expect(yanit.status).toBe(kod);
    expect(await yanit.text()).not.toContain(KISI);
    expect(veriOku).not.toHaveBeenCalled();
    expect(ekle).not.toHaveBeenCalled();
  });
});
