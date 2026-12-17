import { describe, expect, it, vi } from "vitest";

import type { UyariYenilemeSonucu } from "@/lib/uyari-kayit";

import {
  uyarilaraEris,
  uyarilarErisimi,
  type UyariBagimliliklari,
  type UyariOkumasi,
} from "./erisim";
import type { Uyari, UyariVerisi } from "./liste";

const DIREKTOR = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const ROLSUZ = { kullaniciId: "kullanici-2", rol: null };

const VERI: UyariVerisi = {
  uyarilar: [],
  turler: [],
  sonHesaplama: null,
  sonBasarili: new Map(),
  ekipAdlari: new Map(),
  kisiAdlari: new Map(),
  notYazanAdlari: new Map(),
};

const KATILIMCI_UYARISI: Uyari = {
  id: 1,
  tur: "devamsizlik",
  konuTuru: "katilimci",
  konuId: "kisi-1",
  ekip: "7",
  aciklama: "Üst üste iki etkinliğe katılmadı",
  deger: 2,
  esik: 2,
  kaynak: "/katilim",
  acilma: new Date("2026-12-14T10:00:00.000Z"),
  sonGorulme: new Date("2026-12-14T15:00:00.000Z"),
  kapanma: null,
  kapanmaNedeni: null,
  kararDurumu: "pending",
  kararNotu: null,
};

const ADLI_VERI: UyariVerisi = {
  ...VERI,
  uyarilar: [KATILIMCI_UYARISI],
  kisiAdlari: new Map([["kisi-1", "Ayşe Yılmaz"]]),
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
    erisimKaydiYaz: vi.fn(async () => {
      sira.push("erisim-kaydi");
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
  it("sıra: hesaplama, sonra okuma ve erişim kaydı; açan kullanıcıyla", async () => {
    const b = bagimliliklar();
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toEqual({
      durum: 200,
      veri: VERI,
      hesaplandi: true,
      adlarGizlendi: false,
    });
    expect(b.sira).toEqual(["hesapla", "oku", "erisim-kaydi"]);
    expect(b.hesapla).toHaveBeenCalledWith("kullanici-1");
    expect(b.erisimKaydiYaz).toHaveBeenCalledTimes(1);
    expect(b.erisimKaydiYaz).toHaveBeenCalledWith("kullanici-1");
  });

  it("okuma erişim kaydını beklemez; ikisi aynı anda başlar", async () => {
    let kaydiBitir: () => void = () => {};
    const b = bagimliliklar({
      erisimKaydiYaz: vi.fn(
        () => new Promise<void>((coz) => (kaydiBitir = coz)),
      ),
    });
    const bekleyen = uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    await vi.waitFor(() => expect(b.oku).toHaveBeenCalled());
    expect(b.erisimKaydiYaz).toHaveBeenCalled();
    kaydiBitir();
    expect((await bekleyen).durum).toBe(200);
  });

  it("erişim kaydı yazılınca katılımcı adları gösterilir", async () => {
    const b = bagimliliklar({
      oku: async () => ({ durum: "tamam", veri: ADLI_VERI }),
    });
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toMatchObject({ durum: 200, adlarGizlendi: false });
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.veri?.kisiAdlari.get("kisi-1")).toBe("Ayşe Yılmaz");
  });

  it("erişim kaydı yazılamazsa adlar gizlenir, uyarı satırları kalır", async () => {
    const b = bagimliliklar({
      oku: async () => ({ durum: "tamam", veri: ADLI_VERI }),
      erisimKaydiYaz: async () => {
        throw new Error("yazılamadı");
      },
    });
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toMatchObject({
      durum: 200,
      hesaplandi: true,
      adlarGizlendi: true,
    });
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.veri?.uyarilar).toEqual([KATILIMCI_UYARISI]);
    expect(sonuc.veri?.kisiAdlari.size).toBe(0);
  });

  it("katılımcı uyarısı yoksa kayıt yazılamasa da adlar gizlendi denmez", async () => {
    const b = bagimliliklar({
      erisimKaydiYaz: async () => {
        throw new Error("yazılamadı");
      },
    });
    const sonuc = await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b });
    expect(sonuc).toMatchObject({ durum: 200, adlarGizlendi: false });
  });

  it("Direktörlük dışı rol hiçbir şey çalıştırmaz", async () => {
    for (const oturum of [ROLSUZ, null]) {
      const b = bagimliliklar();
      const sonuc = await uyarilaraEris({ oturum, bagimliliklar: b });
      expect(sonuc.durum).toBe(oturum === null ? 401 : 403);
      expect(b.sira).toEqual([]);
    }
  });

  it("izin yoksa (yetkisiz) 403; okuma ve erişim kaydı yapılmaz", async () => {
    const b = bagimliliklar({ hesapla: async () => ({ durum: "yetkisiz" }) });
    expect(await uyarilaraEris({ oturum: DIREKTOR, bagimliliklar: b })).toEqual(
      { durum: 403 },
    );
    expect(b.oku).not.toHaveBeenCalled();
    expect(b.erisimKaydiYaz).not.toHaveBeenCalled();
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
      ).toEqual({
        durum: 200,
        veri: VERI,
        hesaplandi: false,
        adlarGizlendi: false,
      });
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
    expect(sonuc).toEqual({
      durum: 200,
      veri: null,
      hesaplandi: true,
      adlarGizlendi: false,
    });
  });
});
