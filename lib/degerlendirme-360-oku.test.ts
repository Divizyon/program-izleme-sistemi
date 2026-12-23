import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

vi.mock("server-only", () => ({}));

const OTURUM = { kullaniciId: "u1", rol: "direktor" as const };
vi.mock("@/lib/oturum", () => ({ oturumuOku: async () => OTURUM }));

const ekleHepsi = vi.fn(async () => {});
vi.mock("@/lib/supabase/erisim-kaydi-deposu", () => ({
  erisimKaydiDeposu: { ekleHepsi },
}));

const bagimliliklar = { oku: vi.fn(), izinler: vi.fn(), logYaz: vi.fn() };
vi.mock("@/lib/supabase/degerlendirme-360-deposu", () => ({
  degerlendirme360Bagimliliklari: bagimliliklar,
}));

const esikleriOku = vi.fn();
vi.mock("@/lib/yetkinlik-esigi-oku", () => ({
  yetkinlikEsikleriniOku: () => esikleriOku(),
}));

/** degerlendirmeyiOku'nun aldığı girdi; erişim kaydı deposunu dener. */
const girdiler: Record<string, unknown>[] = [];
vi.mock("@/lib/degerlendirme-360/okuma", () => ({
  degerlendirmeyiOku: async (girdi: {
    erisimDeposu: { ekleHepsi(k: ErisimKaydi[]): Promise<void> };
  }) => {
    girdiler.push(girdi);
    await girdi.erisimDeposu.ekleHepsi([
      {
        kullaniciId: "u1",
        katilimciId: "k1",
        ekran: "degerlendirme_360",
        zaman: new Date(),
      },
    ]);
    return { durum: 403 };
  },
}));

const { degerlendirme360uOku } = await import("./degerlendirme-360-oku");

describe("degerlendirme360uOku · 360 okumasının tek giriş noktası (A2)", () => {
  beforeEach(() => {
    girdiler.length = 0;
    ekleHepsi.mockClear();
    esikleriOku.mockReset();
    esikleriOku.mockResolvedValue([]);
  });

  it("oturum ve depo bağımlılıklarıyla degerlendirmeyiOku'yu çağırır; eşikleri döner", async () => {
    const esikler = [{ yetkinlikId: "y", esik: 0.5, degisti: "2026-12-10" }];
    esikleriOku.mockResolvedValue(esikler);
    const { sonuc, esikler: okunan } = await degerlendirme360uOku("ekran");
    expect(sonuc).toEqual({ durum: 403 });
    expect(okunan).toEqual(esikler);
    expect(girdiler[0]).toMatchObject({ oturum: OTURUM, ...bagimliliklar });
  });

  it("ekran: gösterilen kişiler için erişim kaydı yazılır", async () => {
    await degerlendirme360uOku("ekran");
    expect(ekleHepsi).toHaveBeenCalledTimes(1);
  });

  it("isaret: kişi gösterilmez, erişim kaydı yazılmaz", async () => {
    await degerlendirme360uOku("isaret");
    expect(girdiler).toHaveLength(1);
    expect(ekleHepsi).not.toHaveBeenCalled();
  });

  it("ornek: izin aynı yerde, 360 görünümleri okunmaz, kayıt ve log yazılmaz", async () => {
    const { esikler } = await degerlendirme360uOku("ornek");
    const girdi = girdiler[0] as unknown as typeof bagimliliklar;
    expect(girdi.izinler).toBe(bagimliliklar.izinler);
    expect(await girdi.oku()).toEqual({
      sonuclar: [],
      iliskiler: [],
      seviyeler: [],
    });
    await girdi.logYaz();
    expect(bagimliliklar.oku).not.toHaveBeenCalled();
    expect(bagimliliklar.logYaz).not.toHaveBeenCalled();
    expect(ekleHepsi).not.toHaveBeenCalled();
    expect(esikleriOku).not.toHaveBeenCalled();
    expect(esikler).toBeNull();
  });

  it("eşikler okunamazsa null (okuma sürer)", async () => {
    esikleriOku.mockRejectedValue(new Error("RLS"));
    const { sonuc, esikler } = await degerlendirme360uOku("isaret");
    expect(esikler).toBeNull();
    expect(sonuc).toEqual({ durum: 403 });
  });
});
