import { describe, expect, it } from "vitest";

import { yetkinlikAdi, yetkinlikSirasi } from "./yetkinlik-adlari";

describe("ekrandaki yetkinlik adları (PO, 23 Aralık)", () => {
  it("360 yetkinlikleri yeni adları ve sırasıyla; bilinmeyen ad sonda, aynen", () => {
    const adlar = [
      "Yeni yetkinlik",
      "Teknik kararlar",
      "Ürün kararları",
      "Kendi işin",
      "İş ve ekip",
      "Teknik derinlik",
      "İletişim",
    ];
    expect(adlar.sort(yetkinlikSirasi).map(yetkinlikAdi)).toEqual([
      "İletişim",
      "Teknik derinlik",
      "Takım çalışması",
      "Sahiplik",
      "Problem çözme",
      "Geri bildirim",
      "Yeni yetkinlik",
    ]);
  });
});
