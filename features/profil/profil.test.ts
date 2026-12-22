import { describe, expect, it } from "vitest";

import {
  AD_BOS,
  AD_UZUN,
  adSoyadSemasi,
  basHarfler,
  FOTOGRAF_BUYUK,
  FOTOGRAF_EN_BUYUK_BAYT,
  FOTOGRAF_GECERSIZ,
  fotografHatasi,
  fotografYolu,
  kendiFotografYoluMu,
  tamAd,
  veriBaglantilari,
} from "./profil";

const KISI = "11111111-2222-3333-4444-555555555555";
const DOSYA = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

describe("basHarfler", () => {
  it("ad ve soyadın ilk harfleri, büyük", () => {
    expect(basHarfler("ayşe", "yılmaz")).toBe("AY");
  });

  it("Türkçe büyük harf: i → İ", () => {
    expect(basHarfler("irem", "işık")).toBe("İİ");
  });

  it("iki kelimeli adda iki ad da (195): Ömer Faruk Demiral → ÖFD", () => {
    expect(basHarfler("Ali Rıza", "Kaya")).toBe("ARK");
    expect(basHarfler("ömer faruk", "demiral")).toBe("ÖFD");
  });

  it("en çok üç harf: adın ilk iki kelimesi, soyadın ilki", () => {
    expect(basHarfler("Ali Rıza Can", "Kaya Demir")).toBe("ARK");
  });

  it("soyad boşsa yalnız adın harfi", () => {
    expect(basHarfler("Selin", "")).toBe("S");
  });

  it("ikisi de boşsa soru işareti", () => {
    expect(basHarfler(" ", "")).toBe("?");
  });
});

describe("tamAd", () => {
  it("boş soyad sona boşluk bırakmaz", () => {
    expect(tamAd("Selin", "")).toBe("Selin");
    expect(tamAd(" Ayşe ", " Yılmaz ")).toBe("Ayşe Yılmaz");
  });
});

describe("adSoyadSemasi", () => {
  it("baştaki ve sondaki boşluğu atar", () => {
    expect(adSoyadSemasi.parse({ ad: " Ayşe ", soyad: " Yılmaz " })).toEqual({
      ad: "Ayşe",
      soyad: "Yılmaz",
    });
  });

  it("ad boş bırakılamaz (AC-7)", () => {
    const sonuc = adSoyadSemasi.safeParse({ ad: "   ", soyad: "Yılmaz" });
    expect(sonuc.success).toBe(false);
    expect(sonuc.error?.issues[0]?.message).toBe(AD_BOS);
  });

  it("soyad boş olabilir", () => {
    expect(adSoyadSemasi.safeParse({ ad: "Selin", soyad: "" }).success).toBe(
      true,
    );
  });

  it("çok uzun ad reddedilir", () => {
    const sonuc = adSoyadSemasi.safeParse({ ad: "a".repeat(81), soyad: "" });
    expect(sonuc.error?.issues[0]?.message).toBe(AD_UZUN);
  });
});

describe("fotografHatasi", () => {
  it("JPEG ve sınırın altı geçerli", () => {
    expect(fotografHatasi("image/jpeg", 1000, JPEG)).toBeNull();
    expect(
      fotografHatasi("image/jpeg", FOTOGRAF_EN_BUYUK_BAYT, JPEG),
    ).toBeNull();
  });

  it("2 MiB'ı aşan ya da boş dosya", () => {
    expect(fotografHatasi("image/jpeg", FOTOGRAF_EN_BUYUK_BAYT + 1, JPEG)).toBe(
      FOTOGRAF_BUYUK,
    );
    expect(fotografHatasi("image/jpeg", 0, JPEG)).toBe(FOTOGRAF_BUYUK);
  });

  it("türü JPEG değilse", () => {
    expect(fotografHatasi("image/png", 1000, JPEG)).toBe(FOTOGRAF_GECERSIZ);
  });

  it("türü JPEG yazsa da içeriği değilse", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
    expect(fotografHatasi("image/jpeg", 1000, png)).toBe(FOTOGRAF_GECERSIZ);
  });
});

describe("fotograf yolu", () => {
  it("<kullanıcı id>/<uuid>.jpg", () => {
    expect(fotografYolu(KISI, DOSYA)).toBe(`${KISI}/${DOSYA}.jpg`);
  });

  it("yalnız kendi klasöründeki geçerli yol silinebilir", () => {
    expect(kendiFotografYoluMu(KISI, `${KISI}/${DOSYA}.jpg`)).toBe(true);
    expect(kendiFotografYoluMu(KISI, `${DOSYA}/${DOSYA}.jpg`)).toBe(false);
    expect(kendiFotografYoluMu(KISI, `${KISI}/baska.jpg`)).toBe(false);
    expect(kendiFotografYoluMu(KISI, `${KISI}/${DOSYA}.jpg/../x`)).toBe(false);
  });
});

describe("veriBaglantilari (195)", () => {
  it("Direktörlük dört ekranı görür, sırayla", () => {
    expect(veriBaglantilari("direktor")).toEqual([
      { ad: "Kaynak Durumu", adres: "/kaynak-durumu" },
      { ad: "Eşleşmeyen Kayıtlar", adres: "/eslesmeyen-kayitlar" },
      { ad: "Erişim Kayıtları", adres: "/erisim-kayitlari" },
      { ad: "Uyarı Ayarları", adres: "/uyari-ayarlari" },
    ]);
  });

  it("rolü olmayan hiçbir bağlantı görmez", () => {
    expect(veriBaglantilari(null)).toEqual([]);
  });
});
