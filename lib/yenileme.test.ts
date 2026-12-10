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

  it("kaynak adı verilirse hata metni kaynağı söyler (T-13.1)", () => {
    expect(yenilemeGorunumu(true, true, "Dijital Günlük").uyari).toBe(
      "Dijital Günlük verisi alınamadı. Önceki veri gösteriliyor.",
    );
    expect(yenilemeGorunumu(true, false, "Dijital Günlük").uyari).toBe(
      "Dijital Günlük verisi alınamadı. Sayılar gösterilemiyor.",
    );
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
