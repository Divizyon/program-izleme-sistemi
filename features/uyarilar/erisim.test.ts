import { describe, expect, it, vi } from "vitest";

import {
  uyarilaraEris,
  uyarilarErisimi,
  type UyariBagimliliklari,
  type UyariVerisi,
} from "./erisim";

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const ROLSUZ = { kullaniciId: "kullanici-2", rol: null };

const VERI: UyariVerisi = {
  uyarilar: [],
  turler: [],
  sonHesaplama: null,
  sonBasarili: new Map(),
};

function bagimliliklar(
  ozellik: Partial<UyariBagimliliklari> = {},
): UyariBagimliliklari & { sira: string[] } {
  const sira: string[] = [];
  return {
    sira,
    izinVar: vi.fn(async () => {
      sira.push("izin");
      return true;
    }),
    hesapla: vi.fn(async () => {
      sira.push("hesapla");
    }),
    oku: vi.fn(async () => {
      sira.push("oku");
      return VERI;
    }),
    ...ozellik,
  };
}

describe("uyarilarErisimi", () => {
  it("yalnızca Direktörlük açar", () => {
    expect(uyarilarErisimi(DIREKTOR)).toBe(200);
    expect(uyarilarErisimi(ROLSUZ)).toBe(403);
    expect(uyarilarErisimi(null)).toBe(401);
  });
});

describe("uyarilaraEris", () => {
  it("sıra: izin, hesaplama, okuma; hesaplamayı açan kullanıcıyla", async () => {
    const b = bagimliliklar();
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toEqual({ durum: 200, veri: VERI, hesaplandi: true });
    expect(b.sira).toEqual(["izin", "hesapla", "oku"]);
    expect(b.hesapla).toHaveBeenCalledWith("kullanici-1");
  });

  it("Direktörlük dışı rol hiçbir şey çalıştırmaz", async () => {
    for (const oturum of [ROLSUZ, null]) {
      const b = bagimliliklar();
      const sonuc = await uyarilaraEris({ oturum, bagimliliklar: b });
      expect(sonuc.durum).toBe(oturum === null ? 401 : 403);
      expect(b.sira).toEqual([]);
    }
  });

  it("izin yoksa 403; hesaplama ve okuma yapılmaz", async () => {
    const b = bagimliliklar({ izinVar: async () => false });
    expect(await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b })).toEqual(
      { durum: 403 },
    );
    expect(b.hesapla).not.toHaveBeenCalled();
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("izin okunamazsa 503", async () => {
    const b = bagimliliklar({
      izinVar: async () => {
        throw new Error("ağ");
      },
    });
    expect(
      (await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b })).durum,
    ).toBe(503);
  });

  it("hesaplama hata verirse kayıttaki son durum gösterilir", async () => {
    const b = bagimliliklar({
      hesapla: async () => {
        throw new Error("kural");
      },
    });
    expect(await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b })).toEqual(
      { durum: 200, veri: VERI, hesaplandi: false },
    );
  });

  it("okunamazsa veri null", async () => {
    const b = bagimliliklar({ oku: async () => null });
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toEqual({ durum: 200, veri: null, hesaplandi: true });
  });
});
