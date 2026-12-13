import { describe, expect, it } from "vitest";

import type { PuanKaydi } from "@/lib/donem-karsilastirma";
import { yetkinlikKimlikHaritasi } from "@/lib/ilerleme-isareti";
import { ilerlemeIsaretle } from "@/lib/ilerleme-isaretleme";

import { guncelIsaretler } from "./ilerlemeyen-yetkinlikler";

// E5-T06'nın işaretleri (lib/ilerleme-isaretleme.ts) E5-T07'nin listelerine
// olduğu gibi girer. Hesap lib'e taşındığında bu bağlantı testi burada kaldı:
// lib bir özelliği içe aktarmaz.

function puan(donem: string, deger: number): PuanKaydi {
  return {
    donem,
    katilimciId: "k1",
    katilimciAdi: "K1",
    ekip: "Ekip A",
    yetkinlik: "İletişim",
    degerlendirici: "genel",
    puan: deger,
    akranEsigiAltinda: false,
  };
}

describe("E5-T06 işaretleri → E5-T07", () => {
  it("her dönem bir öncekiyle karşılaştırılır; E5-T07 ardışık dönemi sayar", () => {
    const veri = ilerlemeIsaretle({
      donemler: [
        { anahtar: "d1", ad: "Sprint 1" },
        { anahtar: "d2", ad: "Sprint 2" },
        { anahtar: "d3", ad: "Sprint 3" },
      ],
      puanlar: [puan("d1", 3), puan("d2", 3.1), puan("d3", 3.2)],
      envanter: [],
      esikler: [],
      varsayilanEsik: 0.3,
      yetkinlikKimlikleri: yetkinlikKimlikHaritasi([
        {
          competency_id: "11111111-1111-4111-8111-111111111111",
          competency_name: "İletişim",
        },
      ]),
    });
    const guncel = guncelIsaretler({ donemler: ["d1", "d2", "d3"], ...veri });
    expect(guncel.length).toBeGreaterThan(0);
    expect(guncel.every((i) => i.ardisikDonem === 2)).toBe(true);
  });
});
