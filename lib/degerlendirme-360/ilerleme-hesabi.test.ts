import { describe, expect, it } from "vitest";

import type { PuanKaydi } from "@/lib/donem-karsilastirma";
import type { EnvanterIterasyonu } from "@/lib/envanter-ilerlemesi";

import {
  ilerlemeyiHesapla,
  type IlerlemeHesabiGirdisi,
} from "./ilerleme-hesabi";
import type { DonemGorunumu } from "./okuma";

const ILETISIM = "11111111-1111-4111-8111-111111111111";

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

function donem(
  donemId: string,
  sprintId: string | null,
  kaynak: DonemGorunumu["kaynak"] = "system",
): DonemGorunumu {
  return { donemId, sprintId, kaynak } as DonemGorunumu;
}

const ITERASYON: EnvanterIterasyonu = {
  iterasyonId: 7,
  ad: "İterasyon 1",
  katilimcilar: [
    {
      kisiId: "k1",
      ad: "K1",
      ekip: "Ekip A",
      bolum: "İletişim",
      baslangic: 3,
      bitis: 2.5,
      fark: -0.5,
      beklenen: null,
    },
  ],
  ekipler: [],
  program: [],
};

// Seçenekler en yeni üstte (E5-T01).
const SECENEKLER = [
  { anahtar: "sprint:2:system", donemIdleri: ["p2"] },
  { anahtar: "sprint:2:peer_import", donemIdleri: ["p2a"] },
  { anahtar: "sprint:1:system", donemIdleri: ["p1"] },
];

function girdi(
  degisiklik: Partial<IlerlemeHesabiGirdisi["veri"]> = {},
  esikler: IlerlemeHesabiGirdisi["esikler"] = [],
): IlerlemeHesabiGirdisi {
  return {
    veri: {
      donemSecenekleri:
        SECENEKLER as IlerlemeHesabiGirdisi["veri"]["donemSecenekleri"],
      donemler: [
        donem("p1", "1"),
        donem("p2", "2"),
        donem("p2a", "2", "peer_import"),
      ],
      karsilastirma: {
        secenekler: [
          { anahtar: "sprint:2:system", ad: "Sprint 2" },
          { anahtar: "sprint:1:system", ad: "Sprint 1" },
        ],
        kayitlar: [puan("sprint:1:system", 3), puan("sprint:2:system", 2.8)],
        ekipPuanlari: [],
      },
      envanter: {
        gorunumVar: true,
        iterasyonlar: [ITERASYON],
        sprintIterasyonlari: [{ sprintId: "2", iterasyonId: 7 }],
      },
      ...degisiklik,
    },
    esikler,
    yetkinlikKimlikleri: new Map([["İletişim", ILETISIM]]),
  };
}

describe("ilerlemeyiHesapla · 360 ekranının verisinden işaretler", () => {
  it("dönemler eskiden yeniye karşılaştırılır; gerileme işaretlenir", () => {
    const v = ilerlemeyiHesapla(girdi());
    const ikiDonem = v?.isaretler.filter((i) => i.kaynak === "iki_donem");
    expect(ikiDonem?.map((i) => [i.donem, i.duzey, i.tur])).toEqual([
      ["sprint:2:system", "program", "geriledi"],
      ["sprint:2:system", "ekip", "geriledi"],
      ["sprint:2:system", "katilimci", "geriledi"],
    ]);
    expect(ikiDonem?.[0]).toMatchObject({
      yetkinlikId: ILETISIM,
      varsayilanEsik: true,
      esik: 0,
    });
  });

  it("yetkinliğin eşiği kimlikle bulunur", () => {
    const v = ilerlemeyiHesapla(
      girdi({}, [{ yetkinlikId: ILETISIM, esik: 0.5, degisti: "2026-12-10" }]),
    );
    expect(v?.isaretler[0]).toMatchObject({ esik: 0.5, varsayilanEsik: false });
  });

  it("envanter işareti yalnız sistem döneminin sprintine bağlanır", () => {
    const envanter = ilerlemeyiHesapla(girdi())?.isaretler.filter(
      (i) => i.kaynak === "donem_ici_envanter",
    );
    expect(envanter?.map((i) => [i.donem, i.katilimciId])).toEqual([
      ["sprint:2:system", "k1"],
    ]);
  });

  it("envanter okunamadıysa ya da yoksa yalnız iki dönem işaretleri", () => {
    for (const envanter of ["hata", null] as const) {
      const v = ilerlemeyiHesapla(girdi({ envanter }));
      expect(v?.isaretler.every((i) => i.kaynak === "iki_donem")).toBe(true);
    }
  });

  it("kişi düzeyi yetkisi yoksa (karşılaştırma yok) null", () => {
    expect(ilerlemeyiHesapla(girdi({ karsilastirma: null }))).toBeNull();
  });

  it("eşikler okunamadıysa null", () => {
    expect(ilerlemeyiHesapla(girdi({}, null))).toBeNull();
  });

  it("işaretler ve kırılım dönem sırasına göre eskiden yeniye döner (A2)", () => {
    // İki sprint de aynı envanter iterasyonunda: sprint 1'in envanter işareti
    // hesapta en sonda üretilir, sonuçta en başta durur.
    const v = ilerlemeyiHesapla(
      girdi({
        envanter: {
          gorunumVar: true,
          iterasyonlar: [ITERASYON],
          sprintIterasyonlari: [
            { sprintId: "1", iterasyonId: 7 },
            { sprintId: "2", iterasyonId: 7 },
          ],
        },
      }),
    );
    expect(v?.isaretler.map((i) => [i.donem, i.kaynak, i.duzey])).toEqual([
      ["sprint:1:system", "donem_ici_envanter", "katilimci"],
      ["sprint:2:system", "iki_donem", "program"],
      ["sprint:2:system", "iki_donem", "ekip"],
      ["sprint:2:system", "iki_donem", "katilimci"],
      ["sprint:2:system", "donem_ici_envanter", "katilimci"],
    ]);
    expect(v?.kirilim.every((k) => k.donem === "sprint:2:system")).toBe(true);
    expect(v?.kirilim.length).toBeGreaterThan(0);
  });
});
