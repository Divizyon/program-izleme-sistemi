import { describe, expect, it } from "vitest";

import {
  katilimciDetayiCevabi,
  katilimciDetayinaEris,
  type DetayErisimGirdisi,
} from "./detay";
import type { ErisimKaydi, ErisimKaydiDeposu } from "./erisim-kaydi";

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

function girdi(ek: Partial<DetayErisimGirdisi>): DetayErisimGirdisi {
  return {
    oturum: { rol: "direktor" },
    kullaniciId: "kullanici-1",
    katilimciId: KATILIMCI,
    depo: sahteDepo().depo,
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
      detay: { katilimciId: KATILIMCI },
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
      girdi({ oturum: { rol: null }, depo }),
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

  it("kullanıcı bilinmiyorsa veri gösterilmez", async () => {
    const { depo, kayitlar } = sahteDepo();
    const sonuc = await katilimciDetayinaEris(
      girdi({ kullaniciId: null, depo }),
    );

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
      girdi({ oturum: { rol: null }, katilimciId: "abc" }),
    );

    expect(sonuc).toEqual({ durum: 403 });
  });

  it("kayıt yazılamazsa veri gösterilmez (503)", async () => {
    const sonuc = await katilimciDetayinaEris(girdi({ depo: bozukDepo }));

    expect(sonuc).toEqual({ durum: 503 });
  });
});

describe("katilimciDetayiCevabi", () => {
  it("rolü olmayan hesaba servis 403 döner ve veri göndermez", async () => {
    const cevap = katilimciDetayiCevabi(
      await katilimciDetayinaEris(girdi({ oturum: { rol: null } })),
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
    expect(await cevap.json()).toEqual({ katilimciId: KATILIMCI });
  });
});
