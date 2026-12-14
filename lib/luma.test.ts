import { describe, expect, it, vi } from "vitest";

import {
  adAnahtari,
  etkinlikleriBagla,
  LUMA_KAYNAGI_YOK,
  lumaEtkinlikleriniDogrula,
  lumaKayitlariniOku,
  onayliKayitlar,
  type LumaAktarimLogu,
  type LumaOkumaBagimliliklari,
} from "./luma";

const konuk = (approval_status: string, user_name: string | null = null) => ({
  approval_status,
  user_name,
  user_first_name: null,
  user_last_name: null,
});

describe("onayliKayitlar", () => {
  it("yalnızca Going (approved) sayılır; bekleme, onay bekleyen, davetli, reddedilen sayılmaz", () => {
    const sonuc = onayliKayitlar([
      konuk("approved", "Zeynep Kaya"),
      konuk("approved", "Ali Demir"),
      konuk("waitlist", "Bekleyen"),
      konuk("pending_approval", "Onay Bekleyen"),
      konuk("invited", "Davetli"),
      konuk("declined", "İptal Eden"),
      konuk("session", "Oturum"),
    ]);
    expect(sonuc).toEqual({
      sayi: 2,
      adlar: ["Ali Demir", "Zeynep Kaya"],
      reddedilen: 0,
    });
  });

  it("adı olmayan kayıt sayılır ama listede yer almaz; ad yoksa ad ve soyad birleşir", () => {
    const sonuc = onayliKayitlar([
      konuk("approved"),
      { ...konuk("approved"), user_first_name: "Can", user_last_name: "Er" },
    ]);
    expect(sonuc.sayi).toBe(2);
    expect(sonuc.adlar).toEqual(["Can Er"]);
  });

  it("doğrulanamayan kayıt sayılmaz, reddedilen olur", () => {
    const sonuc = onayliKayitlar([{ user_name: "Durumsuz" }, "bozuk"]);
    expect(sonuc).toEqual({ sayi: 0, adlar: [], reddedilen: 2 });
  });
});

describe("lumaEtkinlikleriniDogrula", () => {
  it("günü Türkiye saatine göre alır; kimliksiz satırı atlar", () => {
    const { etkinlikler, reddedilen } = lumaEtkinlikleriniDogrula([
      { id: "evt-1", name: "Demo Günü", start_at: "2026-12-07T22:30:00Z" },
      { id: "evt-2", name: "", start_at: null },
      { name: "Kimliksiz" },
    ]);
    expect(etkinlikler).toEqual([
      { id: "evt-1", ad: "Demo Günü", gun: "2026-12-08" },
      { id: "evt-2", ad: null, gun: null },
    ]);
    expect(reddedilen).toBe(1);
  });
});

describe("adAnahtari", () => {
  it("boşlukları sadeleştirir, Türkçe küçük harfe çevirir", () => {
    expect(adAnahtari("  İLK   Demo ")).toBe("ilk demo");
  });
});

describe("etkinlikleriBagla", () => {
  it("aynı adla bağlar; Luma'da karşılığı yoksa null, Luma'ya özgü etkinlik sonuçta yok", () => {
    const baglar = etkinlikleriBagla(
      [
        { id: "1", baslik: "Demo Günü", gun: "2026-12-07" },
        { id: "2", baslik: "Atölye", gun: "2026-12-08" },
        { id: "3", baslik: null, gun: "2026-12-09" },
      ],
      [
        { id: "evt-a", ad: "demo  günü", gun: "2026-12-01" },
        { id: "evt-x", ad: "Yalnızca Luma", gun: "2026-12-07" },
      ],
    );
    expect([...baglar]).toEqual([
      ["1", "evt-a"],
      ["2", null],
      ["3", null],
    ]);
  });

  it("aynı adlı birden çok etkinlikte tarih de eşleşir", () => {
    const baglar = etkinlikleriBagla(
      [
        { id: "1", baslik: "Mentor Saati", gun: "2026-12-07" },
        { id: "2", baslik: "Mentor Saati", gun: "2026-12-14" },
        { id: "3", baslik: "Mentor Saati", gun: "2026-12-21" },
      ],
      [
        { id: "evt-7", ad: "Mentor Saati", gun: "2026-12-07" },
        { id: "evt-14", ad: "Mentor Saati", gun: "2026-12-14" },
      ],
    );
    expect([...baglar]).toEqual([
      ["1", "evt-7"],
      ["2", "evt-14"],
      ["3", null],
    ]);
  });

  it("Luma'da aynı adlı iki etkinlik varsa tek Günlük etkinliği de tarihle bağlanır", () => {
    const baglar = etkinlikleriBagla(
      [{ id: "1", baslik: "Kapanış", gun: "2026-12-20" }],
      [
        { id: "evt-eski", ad: "Kapanış", gun: "2025-12-20" },
        { id: "evt-yeni", ad: "Kapanış", gun: "2026-12-20" },
      ],
    );
    expect(baglar.get("1")).toBe("evt-yeni");
  });

  it("ad ve tarih tek etkinliğe inmiyorsa bağlanmaz", () => {
    const baglar = etkinlikleriBagla(
      [{ id: "1", baslik: "Kapanış", gun: "2026-12-20" }],
      [
        { id: "evt-1", ad: "Kapanış", gun: "2026-12-20" },
        { id: "evt-2", ad: "Kapanış", gun: "2026-12-20" },
      ],
    );
    expect(baglar.get("1")).toBeNull();
  });
});

function bagimlilik(
  ek: Partial<LumaOkumaBagimliliklari> = {},
): LumaOkumaBagimliliklari & { loglar: LumaAktarimLogu[] } {
  const loglar: LumaAktarimLogu[] = [];
  return {
    loglar,
    kaynakVar: () => true,
    etkinlikleriOku: async () => [
      { id: "evt-a", name: "Demo Günü", start_at: "2026-12-07T09:00:00Z" },
      { id: "evt-x", name: "Yalnızca Luma", start_at: "2026-12-07T09:00:00Z" },
    ],
    kayitlariOku: async () => [konuk("approved", "Ali"), konuk("waitlist")],
    logYaz: async (log) => {
      loglar.push(log);
    },
    simdi: () => new Date("2026-12-11T10:00:00Z"),
    ...ek,
  };
}

const GUNLUK = [
  { id: "1", baslik: "Demo Günü", gun: "2026-12-07" },
  { id: "2", baslik: "Atölye", gun: "2026-12-08" },
];

describe("lumaKayitlariniOku", () => {
  it("kaynak yoksa Luma okunmaz", async () => {
    const etkinlikleriOku = vi.fn();
    const b = bagimlilik({ kaynakVar: () => false, etkinlikleriOku });
    expect(await lumaKayitlariniOku(GUNLUK, b)).toEqual({
      durum: "kaynak_yok",
    });
    expect(etkinlikleriOku).not.toHaveBeenCalled();
    expect(b.loglar).toEqual([]);
  });

  it("kaynak belli olana kadarki bağımlılık 'kaynak_yok' verir", async () => {
    expect(await lumaKayitlariniOku(GUNLUK, LUMA_KAYNAGI_YOK)).toEqual({
      durum: "kaynak_yok",
    });
  });

  it("yalnızca bağlanan etkinliğin kayıtlarını okur, Going sayar ve başarılı log yazar", async () => {
    const kayitlariOku = vi.fn(async () => [
      konuk("approved", "Ali"),
      konuk("waitlist"),
    ]);
    const b = bagimlilik({ kayitlariOku });
    const sonuc = await lumaKayitlariniOku(GUNLUK, b);
    expect(sonuc).toEqual({
      durum: "tamam",
      kayitlar: new Map([
        ["1", { sayi: 1, adlar: ["Ali"] }],
        ["2", null],
      ]),
    });
    expect(kayitlariOku).toHaveBeenCalledTimes(1);
    expect(kayitlariOku).toHaveBeenCalledWith("evt-a");
    expect(b.loglar).toMatchObject([
      { sonuc: "success", islenen: 2, reddedilen: 0 },
    ]);
  });

  it("bağlanan etkinliklerin kayıtları birbirini beklemeden okunur (Performans 4)", async () => {
    let bekleyen = 0;
    let enCok = 0;
    const kayitlariOku = vi.fn(async () => {
      bekleyen++;
      enCok = Math.max(enCok, bekleyen);
      await new Promise((r) => setTimeout(r, 5));
      bekleyen--;
      return [konuk("approved", "Ali")];
    });
    const b = bagimlilik({
      kayitlariOku,
      etkinlikleriOku: async () => [
        { id: "evt-a", name: "Demo Günü", start_at: "2026-12-07T09:00:00Z" },
        { id: "evt-b", name: "Atölye", start_at: "2026-12-08T09:00:00Z" },
      ],
    });
    const sonuc = await lumaKayitlariniOku(GUNLUK, b);
    expect(kayitlariOku).toHaveBeenCalledTimes(2);
    expect(enCok).toBe(2);
    expect(sonuc).toEqual({
      durum: "tamam",
      kayitlar: new Map([
        ["1", { sayi: 1, adlar: ["Ali"] }],
        ["2", { sayi: 1, adlar: ["Ali"] }],
      ]),
    });
  });

  it("okuma hatasında 'hata' döner ve başarısız log yazar", async () => {
    const b = bagimlilik({
      etkinlikleriOku: async () => {
        throw new Error("Luma yanıtı 500");
      },
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await lumaKayitlariniOku(GUNLUK, b)).toEqual({ durum: "hata" });
    expect(b.loglar).toMatchObject([{ sonuc: "failed", islenen: 0 }]);
  });

  it("log yazılamazsa okuma sonucu bozulmaz", async () => {
    const b = bagimlilik({
      logYaz: async () => {
        throw new Error("kısıt");
      },
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await lumaKayitlariniOku(GUNLUK, b)).durum).toBe("tamam");
  });
});
