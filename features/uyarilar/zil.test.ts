import { describe, expect, it, vi } from "vitest";

import type { OkunanUyari, UyariOkumaSonucu } from "@/lib/uyari-kayit";

import {
  yeniUyariGeldi,
  zilEtiketi,
  zilGorunur,
  zilRozeti,
  zilSayisiniOku,
  zilUyarilariniOku,
} from "./zil";

const DIREKTOR = { kullaniciId: "k1", rol: "direktor" as const };

const UYARI = {
  id: "7",
  tur: "talep_yanit_bekliyor",
  konu: { tur: "katilimci", id: "kisi-1" },
  ekipRef: "3",
  aciklama: "2 talep 10 günden uzun süredir yanıt bekliyor.",
  deger: 2,
  esik: 10,
  baglanti: "/katilim/gunluk/talepler",
  ilkGorulme: "2026-12-17T09:00:00Z",
  sonGorulme: "2026-12-18T09:00:00Z",
  kapanma: null,
  kararDurumu: "pending",
  kararNotu: { metin: "gizli not", yazan: "k9", zaman: "2026-12-18T10:00:00Z" },
} as unknown as OkunanUyari;

function tamam(acik: OkunanUyari[]): UyariOkumaSonucu {
  return {
    durum: "tamam",
    acik,
    gecmis: [],
    turler: [],
    sonHesaplama: null,
    sonBasarili: {},
  };
}

describe("zilGorunur", () => {
  it("Direktörlükte görünür; rolsüz ve oturumsuz hesapta görünmez", () => {
    expect(zilGorunur(DIREKTOR)).toBe(true);
    expect(zilGorunur({ kullaniciId: "k1", rol: null })).toBe(false);
    expect(zilGorunur(null)).toBe(false);
  });
});

describe("zilUyarilariniOku", () => {
  it("önce hesaplar, sonra okur; hesaplama hata verirse yine okur", async () => {
    const sira: string[] = [];
    const sonuc = await zilUyarilariniOku({
      oturum: DIREKTOR,
      hesapla: async (k) => {
        sira.push(`hesapla:${k}`);
        throw new Error("hesap");
      },
      oku: async () => {
        sira.push("oku");
        return tamam([]);
      },
    });
    expect(sira).toEqual(["hesapla:k1", "oku"]);
    expect(sonuc).toEqual({ durum: "tamam", uyarilar: [] });
  });

  it("rol yoksa hesaplamaz", async () => {
    const hesapla = vi.fn();
    await zilUyarilariniOku({
      oturum: { kullaniciId: "k", rol: null },
      hesapla,
      oku: vi.fn(),
    });
    expect(hesapla).not.toHaveBeenCalled();
  });

  it("rol yoksa okumaya gitmez", async () => {
    const oku = vi.fn();
    expect(
      await zilUyarilariniOku({ oturum: { kullaniciId: "k", rol: null }, oku }),
    ).toEqual({ durum: "yetkisiz" });
    expect(oku).not.toHaveBeenCalled();
  });

  it("açık uyarıları döner; konu kimliği ve karar notu istemciye gitmez", async () => {
    const sonuc = await zilUyarilariniOku({
      oturum: DIREKTOR,
      oku: async () => tamam([UYARI]),
    });
    expect(sonuc).toEqual({
      durum: "tamam",
      uyarilar: [
        {
          id: "7",
          tur: "talep_yanit_bekliyor",
          konuTuru: "katilimci",
          aciklama: "2 talep 10 günden uzun süredir yanıt bekliyor.",
          deger: 2,
          esik: 10,
          ilkGorulme: "2026-12-17T09:00:00Z",
          kararDurumu: "pending",
          baglanti: "/katilim/gunluk/talepler",
        },
      ],
    });
    expect(JSON.stringify(sonuc)).not.toContain("kisi-1");
    expect(JSON.stringify(sonuc)).not.toContain("gizli not");
  });

  it("pencere açılınca adlar erişim kaydıyla gelir; kayıt yazılamazsa kişi adı yok", async () => {
    const EKIP = { ...UYARI, id: "8", konu: { tur: "ekip", id: "3" } };
    const oku = async () => tamam([UYARI, EKIP as OkunanUyari]);
    const adlar = {
      oku: async () =>
        new Map([
          ["katilimci|kisi-1", "Ali Uğur"],
          ["ekip|3", "Marketplace"],
        ]),
      erisimKaydiYaz: vi.fn(async () => {}),
    };
    const adlari = async (a: typeof adlar) => {
      const s = await zilUyarilariniOku({ oturum: DIREKTOR, oku, adlar: a });
      return s.durum === "tamam" ? s.uyarilar.map((u) => u.konu?.ad) : null;
    };
    expect(await adlari(adlar)).toEqual(["Ali Uğur", "Marketplace"]);
    expect(adlar.erisimKaydiYaz).toHaveBeenCalledExactlyOnceWith("k1");
    const hatali = {
      ...adlar,
      erisimKaydiYaz: vi.fn(async () => {
        throw new Error("kayıt");
      }),
    };
    expect(await adlari(hatali)).toEqual([undefined, "Marketplace"]);
  });

  it("izin yoksa yetkisiz, okuma hata verirse ya da fırlatırsa hata döner", async () => {
    expect(
      await zilUyarilariniOku({
        oturum: DIREKTOR,
        oku: async () => ({ durum: "yetkisiz" }),
      }),
    ).toEqual({ durum: "yetkisiz" });
    expect(
      await zilUyarilariniOku({
        oturum: DIREKTOR,
        oku: async () => ({ durum: "hata" }),
      }),
    ).toEqual({ durum: "hata" });
    expect(
      await zilUyarilariniOku({
        oturum: DIREKTOR,
        oku: async () => {
          throw new Error("ağ");
        },
      }),
    ).toEqual({ durum: "hata" });
  });
});

describe("zil rozeti ve etiketi", () => {
  it("sayı yoksa ya da sıfırsa rozet yok; 99'dan büyükse 99+", () => {
    expect(zilRozeti(null)).toBeNull();
    expect(zilRozeti(0)).toBeNull();
    expect(zilRozeti(5)).toBe("5");
    expect(zilRozeti(120)).toBe("99+");
  });

  it("ekran okuyucu adı sayıyı söyler", () => {
    expect(zilEtiketi(null)).toBe("Uyarılar");
    expect(zilEtiketi(0)).toBe("Uyarılar, açık uyarı yok");
    expect(zilEtiketi(3)).toBe("Uyarılar, 3 açık");
  });
});

describe("yeniUyariGeldi", () => {
  it("sayı artınca evet, aynı kalınca ya da azalınca hayır", () => {
    expect(yeniUyariGeldi(2, 3)).toBe(true);
    expect(yeniUyariGeldi(0, 1)).toBe(true);
    expect(yeniUyariGeldi(3, 3)).toBe(false);
    expect(yeniUyariGeldi(3, 1)).toBe(false);
  });

  it("sayılardan biri bilinmiyorsa sallanmaz", () => {
    expect(yeniUyariGeldi(null, 3)).toBe(false);
    expect(yeniUyariGeldi(2, null)).toBe(false);
  });
});

describe("zilSayisiniOku", () => {
  it("rolü olmayana okumadan null döner", async () => {
    const oku = vi.fn(async () => 4);
    expect(await zilSayisiniOku({ oturum: null, oku })).toBeNull();
    expect(oku).not.toHaveBeenCalled();
  });

  it("yetkili role sayıyı döner; okuma fırlatırsa null", async () => {
    const oturum = DIREKTOR;
    expect(await zilSayisiniOku({ oturum, oku: async () => 4 })).toBe(4);
    expect(
      await zilSayisiniOku({
        oturum,
        oku: async () => {
          throw new Error("x");
        },
      }),
    ).toBeNull();
  });
});
