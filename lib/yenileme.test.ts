import { describe, expect, it } from "vitest";

import {
  korunanIcerik,
  SAYI_YOK,
  YENILEME_METINLERI,
  yenilemeGorunumu,
} from "./yenileme";

describe("ortak yenileme (T-52.2)", () => {
  it("okuma başarılıysa güncel veri, uyarı yok", () => {
    expect(yenilemeGorunumu(false, true)).toEqual({
      icerik: "guncel",
      uyari: null,
    });
    expect(yenilemeGorunumu(false, false)).toEqual({
      icerik: "guncel",
      uyari: null,
    });
  });

  it("veri alınamazsa hata mesajı; önceki veri varsa o gösterilir", () => {
    expect(yenilemeGorunumu(true, true)).toEqual({
      icerik: "onceki",
      uyari: "Veri alınamadı. Önceki veri gösteriliyor.",
    });
  });

  it("kaynak verilirse uyarı kaynağa ulaşılamadığını söyler (T-13.1, E4-T07)", () => {
    expect(yenilemeGorunumu(true, true, "gunluk").uyari).toBe(
      "Dijital Günlük'e şu an ulaşılamıyor. Önceki veri gösteriliyor.",
    );
    expect(yenilemeGorunumu(true, true, "marketplace").uyari).toBe(
      "Marketplace'e şu an ulaşılamıyor. Önceki veri gösteriliyor.",
    );
    expect(yenilemeGorunumu(true, true, "degerlendirme").uyari).toBe(
      "360° Değerlendirme'ye şu an ulaşılamıyor. Önceki veri gösteriliyor.",
    );
  });

  it("kaynakta hiç başarılı okuma yoksa 'Veri yok.' (E4-T07)", () => {
    expect(yenilemeGorunumu(true, false, "gunluk")).toEqual({
      icerik: "bos",
      uyari: "Dijital Günlük'e şu an ulaşılamıyor. Veri yok.",
    });
  });

  it("okuma başarılı olunca kaynak uyarısı kalkar (E4-T07)", () => {
    expect(yenilemeGorunumu(false, true, "marketplace")).toEqual({
      icerik: "guncel",
      uyari: null,
    });
  });

  it("ilk yükleme hatasında boş hali (sayılar '—') gösterilir", () => {
    expect(yenilemeGorunumu(true, false)).toEqual({
      icerik: "bos",
      uyari: "Veri alınamadı. Sayılar gösterilemiyor.",
    });
    expect(SAYI_YOK).toBe("—");
  });

  it("başarısız yenilemede önceki içerik korunur, başarılıda yenisi alınır", () => {
    expect(korunanIcerik("eski", null)).toBe("eski");
    expect(korunanIcerik("eski", "yeni")).toBe("yeni");
    expect(korunanIcerik(null, null)).toBeNull();
    expect(korunanIcerik(null, "ilk")).toBe("ilk");
  });

  it("düğme metinleri", () => {
    expect(YENILEME_METINLERI.tekrarDene).toBe("Tekrar dene");
    expect(YENILEME_METINLERI.sonBasarili).toBe("Son başarılı güncelleme");
  });
});
