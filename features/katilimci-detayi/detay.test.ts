import { describe, expect, it } from "vitest";

import {
  katilimciDetayiCevabi,
  katilimciDetayinaEris,
  type DetayErisimGirdisi,
} from "./detay";
import type { DetayVerisi } from "./etkinlikler";
import type { ErisimKaydi, ErisimKaydiDeposu } from "@/lib/erisim-kaydi";

const ZAMAN = new Date("2026-12-05T10:00:00Z");
const KATILIMCI = "00000000-0000-4000-8000-000000000007";

function sahteDepo() {
  const kayitlar: ErisimKaydi[] = [];
  const depo: ErisimKaydiDeposu = {
    async ekle(kayit) {
      kayitlar.push(kayit);
    },
  };
  return { depo, kayitlar };
}

const bozukDepo: ErisimKaydiDeposu = {
  async ekle() {
    throw new Error("yazılamadı");
  },
};

const VERI: DetayVerisi = { durum: "program_yok" };
const veriOku = async (): Promise<DetayVerisi> => VERI;

function girdi(ek: Partial<DetayErisimGirdisi>): DetayErisimGirdisi {
  return {
    oturum: { kullaniciId: "kullanici-1", rol: "direktor" },
    katilimciId: KATILIMCI,
    depo: sahteDepo().depo,
    veriOku,
    simdi: () => ZAMAN,
    ...ek,
  };
}

describe("katilimciDetayinaEris", () => {
  it("Direktörlük detayı görür ve erişim kaydedilir", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciDetayinaEris(girdi({ depo }));

    expect(sonuc).toEqual({
      durum: 200,
      detay: { katilimciId: KATILIMCI, veri: VERI },
    });
    expect(kayitlar).toEqual([
      {
        kullaniciId: "kullanici-1",
        katilimciId: KATILIMCI,
        ekran: "katilimci_detayi",
        zaman: ZAMAN,
      },
    ]);
  });

  it("rolü olmayan hesap 403 alır ve kayıt yazılmaz", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciDetayinaEris(
      girdi({ oturum: { kullaniciId: "kullanici-1", rol: null }, depo }),
    );

    expect(sonuc).toEqual({ durum: 403 });
    expect(kayitlar).toEqual([]);
  });

  it("her erişim ayrı kayda geçer", async () => {
    const { depo, kayitlar } = sahteDepo();
    await katilimciDetayinaEris(girdi({ depo }));
    await katilimciDetayinaEris(girdi({ depo }));

    expect(kayitlar).toHaveLength(2);
  });

  it("oturum yoksa 401 ve kayıt yazılmaz", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciDetayinaEris(girdi({ oturum: null, depo }));

    expect(sonuc).toEqual({ durum: 401 });
    expect(kayitlar).toEqual([]);
  });

  it("kimlik UUID değilse 404 ve kayıt yazılmaz", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciDetayinaEris(
      girdi({ katilimciId: "abc", depo }),
    );

    expect(sonuc).toEqual({ durum: 404 });
    expect(kayitlar).toEqual([]);
  });

  it("yetkisiz rol geçersiz kimlikte de 403 alır", async () => {
    const sonuc = await katilimciDetayinaEris(
      girdi({
        oturum: { kullaniciId: "kullanici-1", rol: null },
        katilimciId: "abc",
      }),
    );

    expect(sonuc).toEqual({ durum: 403 });
  });

  it("kayıt yazılamazsa veri gösterilmez (503); okuma paralel başlasa da sonucu atılır", async () => {
    const sonuc = await katilimciDetayinaEris(
      girdi({ depo: bozukDepo, veriOku: async () => VERI }),
    );

    expect(sonuc).toEqual({ durum: 503 });
    expect(JSON.stringify(sonuc)).not.toContain("detay");
  });

  it("erişim kaydı ve okuma aynı anda başlar (Performans 7)", async () => {
    let kayitBitti = false;
    let okumaKayittanOnceBasladi = false;
    const sonuc = await katilimciDetayinaEris(
      girdi({
        depo: {
          async ekle() {
            await new Promise((r) => setTimeout(r, 5));
            kayitBitti = true;
          },
        },
        veriOku: async () => {
          okumaKayittanOnceBasladi = !kayitBitti;
          return VERI;
        },
      }),
    );

    expect(sonuc.durum).toBe(200);
    expect(okumaKayittanOnceBasladi).toBe(true);
  });

  it("kayıt da okuma da hata verirse 503 döner; okuma hatası gizlenir", async () => {
    const sonuc = await katilimciDetayinaEris(
      girdi({
        depo: bozukDepo,
        veriOku: async () => {
          throw new Error("okunamadı");
        },
      }),
    );
    expect(sonuc).toEqual({ durum: 503 });
  });

  it("kayıt yazıldı ama okuma hata verdiyse hata yukarı çıkar (eskisi gibi)", async () => {
    await expect(
      katilimciDetayinaEris(
        girdi({
          veriOku: async () => {
            throw new Error("okunamadı");
          },
        }),
      ),
    ).rejects.toThrow("okunamadı");
  });

  it("rolü olmayan hesapta veri okunmaz", async () => {
    let okundu = false;
    await katilimciDetayinaEris(
      girdi({
        oturum: { kullaniciId: "kullanici-1", rol: null },
        veriOku: async () => {
          okundu = true;
          return VERI;
        },
      }),
    );

    expect(okundu).toBe(false);
  });

  it("katılımcı programda bulunamazsa 404", async () => {
    const sonuc = await katilimciDetayinaEris(
      girdi({ veriOku: async () => ({ durum: "bulunamadi" }) }),
    );

    expect(sonuc).toEqual({ durum: 404 });
  });
});

describe("katilimciDetayiCevabi", () => {
  it("rolü olmayan hesaba servis 403 döner ve veri göndermez", async () => {
    const cevap = katilimciDetayiCevabi(
      await katilimciDetayinaEris(
        girdi({ oturum: { kullaniciId: "kullanici-1", rol: null } }),
      ),
    );

    expect(cevap.status).toBe(403);
    expect(await cevap.text()).toBe("");
  });

  it("geçersiz kimlikte servis 404 döner", async () => {
    const cevap = katilimciDetayiCevabi(
      await katilimciDetayinaEris(girdi({ katilimciId: "abc" })),
    );

    expect(cevap.status).toBe(404);
  });

  it("oturumsuz istek 401 alır", async () => {
    const cevap = katilimciDetayiCevabi(
      await katilimciDetayinaEris(girdi({ oturum: null })),
    );

    expect(cevap.status).toBe(401);
  });

  it("kayıt yazılamazsa servis 503 döner, veri göndermez ve önbelleğe girmez", async () => {
    const cevap = katilimciDetayiCevabi(
      await katilimciDetayinaEris(girdi({ depo: bozukDepo })),
    );

    expect(cevap.status).toBe(503);
    expect(cevap.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await cevap.text()).toBe("");
  });

  it("izinli cevap veriyi döner ve önbelleğe girmez", async () => {
    const cevap = katilimciDetayiCevabi(await katilimciDetayinaEris(girdi({})));

    expect(cevap.status).toBe(200);
    expect(cevap.headers.get("Cache-Control")).toBe("private, no-store");
    expect(await cevap.json()).toEqual({ katilimciId: KATILIMCI, veri: VERI });
  });
});
