import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Degerlendirme360Verisi } from "@/lib/degerlendirme-360/okuma";

vi.mock("server-only", () => ({}));

const okuma = vi.fn();
vi.mock("@/lib/degerlendirme-360-oku", () => ({
  degerlendirme360uOku: (amac: string) => okuma(amac),
}));

const { ilerlemeIsaretleriniOku } = await import("./ilerleme-isareti-oku");

const ILETISIM = "11111111-1111-4111-8111-111111111111";

function puan(donem: string, deger: number) {
  return {
    donem,
    katilimciId: "k1",
    katilimciAdi: "K1",
    ekip: "Ekip A",
    yetkinlik: "İletişim",
    degerlendirici: "genel",
    puan: deger,
    akranEsigiAltinda: false,
  };
}

/** 360 okumasının 200 sonucu: iki dönem, iletişimde gerileme. */
function okunan(degisiklik: Partial<Degerlendirme360Verisi> = {}) {
  return {
    durum: 200 as const,
    yetkinlikKimlikleri: new Map([["İletişim", ILETISIM]]),
    veri: {
      donemSecenekleri: [
        { anahtar: "sprint:2:system", donemIdleri: ["p2"] },
        { anahtar: "sprint:1:system", donemIdleri: ["p1"] },
      ],
      donemler: [],
      karsilastirma: {
        secenekler: [
          { anahtar: "sprint:2:system", ad: "Sprint 2" },
          { anahtar: "sprint:1:system", ad: "Sprint 1" },
        ],
        kayitlar: [puan("sprint:1:system", 3), puan("sprint:2:system", 2.5)],
        ekipPuanlari: [],
      },
      envanter: null,
      ...degisiklik,
    } as unknown as Degerlendirme360Verisi,
  };
}

describe("ilerlemeIsaretleriniOku (A yolu A2)", () => {
  beforeEach(() => {
    okuma.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("360 ekranıyla aynı okumayı erişim kaydı yazmadan ister ve işaretleri hesaplar", async () => {
    okuma.mockResolvedValue({ sonuc: okunan(), esikler: [] });
    const v = await ilerlemeIsaretleriniOku();
    expect(okuma).toHaveBeenCalledWith("isaret");
    expect(v?.isaretler.map((i) => [i.donem, i.duzey, i.tur])).toEqual([
      ["sprint:2:system", "program", "geriledi"],
      ["sprint:2:system", "ekip", "geriledi"],
      ["sprint:2:system", "katilimci", "geriledi"],
    ]);
    expect(v?.isaretler[0]).toMatchObject({ yetkinlikId: ILETISIM });
  });

  it.each([401, 403, 502, 503] as const)(
    "okuma %i dönerse null",
    async (durum) => {
      okuma.mockResolvedValue({ sonuc: { durum }, esikler: [] });
      expect(await ilerlemeIsaretleriniOku()).toBeNull();
    },
  );

  it("eşikler okunamadıysa null (varsayılana düşülmez)", async () => {
    okuma.mockResolvedValue({ sonuc: okunan(), esikler: null });
    expect(await ilerlemeIsaretleriniOku()).toBeNull();
  });

  it("kişi düzeyi yetkisi yoksa (karşılaştırma yok) null", async () => {
    okuma.mockResolvedValue({
      sonuc: okunan({ karsilastirma: null }),
      esikler: [],
    });
    expect(await ilerlemeIsaretleriniOku()).toBeNull();
  });

  it("okuma hata fırlatırsa null döner, fırlatmaz", async () => {
    okuma.mockRejectedValue(new Error("ağ yok"));
    await expect(ilerlemeIsaretleriniOku()).resolves.toBeNull();
    expect(console.error).toHaveBeenCalled();
  });
});
