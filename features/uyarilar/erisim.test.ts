import { describe, expect, it, vi } from "vitest";

import type { UyariYenilemeSonucu } from "@/lib/uyari-kayit";

import {
  uyarilaraEris,
  uyarilarErisimi,
  type UyariBagimliliklari,
  type UyariOkumasi,
} from "./erisim";
import type { UyariVerisi } from "./liste";

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const ROLSUZ = { kullaniciId: "kullanici-2", rol: null };

const VERI: UyariVerisi = {
  uyarilar: [],
  turler: [],
  sonHesaplama: null,
  sonBasarili: new Map(),
  ekipAdlari: new Map(),
};

const TAMAM: UyariYenilemeSonucu = {
  durum: "tamam",
  hesaplamaZamani: "2026-12-14T15:00:00.000Z",
  hataliTurler: [],
};

function bagimliliklar(
  ozellik: Partial<UyariBagimliliklari> = {},
): UyariBagimliliklari & { sira: string[] } {
  const sira: string[] = [];
  return {
    sira,
    hesapla: vi.fn(async () => {
      sira.push("hesapla");
      return TAMAM;
    }),
    oku: vi.fn(async (): Promise<UyariOkumasi> => {
      sira.push("oku");
      return { durum: "tamam", veri: VERI };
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
  it("sıra: hesaplama, sonra okuma; hesaplamayı açan kullanıcıyla", async () => {
    const b = bagimliliklar();
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toEqual({ durum: 200, veri: VERI, hesaplandi: true });
    expect(b.sira).toEqual(["hesapla", "oku"]);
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

  it("izin yoksa (yetkisiz) 403; okuma yapılmaz", async () => {
    const b = bagimliliklar({ hesapla: async () => ({ durum: "yetkisiz" }) });
    expect(await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b })).toEqual(
      { durum: 403 },
    );
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("okuma yetkisiz derse 403", async () => {
    const b = bagimliliklar({ oku: async () => ({ durum: "yetkisiz" }) });
    expect(
      (await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b })).durum,
    ).toBe(403);
  });

  it("hesaplama hata verirse kayıttaki son durum gösterilir", async () => {
    for (const hesapla of [
      async (): Promise<UyariYenilemeSonucu> => ({ durum: "hata" }),
      async (): Promise<UyariYenilemeSonucu> => {
        throw new Error("beklenmedik");
      },
    ]) {
      const b = bagimliliklar({ hesapla });
      expect(
        await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b }),
      ).toEqual({ durum: 200, veri: VERI, hesaplandi: false });
    }
  });

  it("bir türün kuralı hata verse de hesaplama tamam sayılır", async () => {
    const b = bagimliliklar({
      hesapla: async () => ({
        ...TAMAM,
        hataliTurler: ["talep_yanit_bekliyor"],
      }),
    });
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toMatchObject({ durum: 200, hesaplandi: true });
  });

  it("okunamazsa veri null", async () => {
    const b = bagimliliklar({ oku: async () => ({ durum: "hata" }) });
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toEqual({ durum: 200, veri: null, hesaplandi: true });
  });
});
