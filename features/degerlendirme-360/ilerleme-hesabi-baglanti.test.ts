import { describe, expect, it } from "vitest";

import type { PuanKaydi } from "@/lib/donem-karsilastirma";
import {
  ilerlemeyiHesapla,
  type IlerlemeHesabiGirdisi,
} from "@/lib/degerlendirme-360/ilerleme-hesabi";
import type { DonemGorunumu } from "@/lib/degerlendirme-360/okuma";

import {
  guncelIsaretler,
  karsilastirmaDonemleri,
} from "./ilerlemeyen-yetkinlikler";

// 360 okumasının işaret hesabı (lib/degerlendirme-360/ilerleme-hesabi.ts)
// E5-T07 panelinin dönem listesiyle aynı anahtarları kullanır. Hesap lib'e
// taşındığında bu bağlantı testi burada kaldı: lib bir özelliği içe aktarmaz.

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

function donem(donemId: string, sprintId: string): DonemGorunumu {
  return { donemId, sprintId, kaynak: "system" } as DonemGorunumu;
}

// Seçenekler en yeni üstte (E5-T01).
const SECENEKLER = [
  { anahtar: "sprint:2:system", donemIdleri: ["p2"] },
  { anahtar: "sprint:1:system", donemIdleri: ["p1"] },
];

const GIRDI: IlerlemeHesabiGirdisi = {
  veri: {
    donemSecenekleri:
      SECENEKLER as IlerlemeHesabiGirdisi["veri"]["donemSecenekleri"],
    donemler: [donem("p1", "1"), donem("p2", "2")],
    karsilastirma: {
      secenekler: [
        { anahtar: "sprint:2:system", ad: "Sprint 2" },
        { anahtar: "sprint:1:system", ad: "Sprint 1" },
      ],
      kayitlar: [puan("sprint:1:system", 3), puan("sprint:2:system", 2.8)],
      ekipPuanlari: [],
    },
    envanter: null,
  },
  esikler: [],
  yetkinlikKimlikleri: new Map([
    ["İletişim", "11111111-1111-4111-8111-111111111111"],
  ]),
};

describe("ilerlemeyiHesapla → E5-T07 paneli", () => {
  it("panelin dönem listesiyle aynı anahtarlar: güncel işaret görünür", () => {
    const v = ilerlemeyiHesapla(GIRDI);
    if (v === null) throw new Error("işaret yok");
    const donemler = karsilastirmaDonemleri(SECENEKLER, "sprint:2:system");
    const guncel = guncelIsaretler({ donemler, ...v });
    expect(guncel.length).toBeGreaterThan(0);
  });
});
