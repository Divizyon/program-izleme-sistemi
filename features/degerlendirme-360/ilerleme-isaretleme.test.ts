import { describe, expect, it } from "vitest";

import { isaretTuru, yetkinlikKimlikHaritasi } from "@/lib/ilerleme-isareti";

import type { Degerlendirici, PuanKaydi } from "./donem-karsilastirma";
import type { EnvanterIterasyonu } from "./envanter-ilerlemesi";
import {
  ilerlemeIsaretle,
  type IsaretlemeGirdisi,
} from "./ilerleme-isaretleme";
import { guncelIsaretler } from "./ilerlemeyen-yetkinlikler";

const D1 = { anahtar: "d1", ad: "Sprint 1" };
const D2 = { anahtar: "d2", ad: "Sprint 2" };
const D3 = { anahtar: "d3", ad: "Sprint 3" };

function puan(
  donem: string,
  katilimciId: string,
  yetkinlik: string,
  deger: number | null,
  degerlendirici: Degerlendirici = "genel",
  ekip = "Ekip A",
): PuanKaydi {
  return {
    donem,
    katilimciId,
    katilimciAdi: katilimciId.toUpperCase(),
    ekip,
    yetkinlik,
    degerlendirici,
    puan: deger,
    akranEsigiAltinda: false,
  };
}

/** Yetkinlik kimlikleri (deg360.competencies.id). */
const ILETISIM = "11111111-1111-4111-8111-111111111111";
const TAKIM = "22222222-2222-4222-8222-222222222222";
const PROBLEM = "33333333-3333-4333-8333-333333333333";

const KIMLIKLER = yetkinlikKimlikHaritasi([
  { competency_id: ILETISIM, competency_name: "İletişim" },
  { competency_id: TAKIM, competency_name: "Takım" },
  { competency_id: PROBLEM, competency_name: "Problem çözme" },
]);

function girdi(p: Partial<IsaretlemeGirdisi>): IsaretlemeGirdisi {
  return {
    donemler: [D1, D2],
    puanlar: [],
    envanter: [],
    esikler: [],
    varsayilanEsik: 0.3,
    yetkinlikKimlikleri: KIMLIKLER,
    ...p,
  };
}

describe("isaretTuru", () => {
  it("eşiğin altı ilerleme yok, sıfırın altı geriledi, eşik ve üstü işaretsiz", () => {
    expect(isaretTuru(0.1, 0.3)).toBe("ilerleme_yok");
    expect(isaretTuru(0, 0.3)).toBe("ilerleme_yok");
    expect(isaretTuru(-0.2, 0.3)).toBe("geriledi");
    expect(isaretTuru(0.3, 0.3)).toBeNull();
    expect(isaretTuru(0.5, 0.3)).toBeNull();
    expect(isaretTuru(null, 0.3)).toBeNull();
  });

  it("iki ondalığa yuvarlar: -0.004 geriledi değil", () => {
    expect(isaretTuru(-0.004, 0.3)).toBe("ilerleme_yok");
    expect(isaretTuru(0.299, 0.3)).toBeNull();
  });
});

describe("ilerlemeIsaretle · iki dönem arası", () => {
  const puanlar = [
    puan("d1", "k1", "İletişim", 3),
    puan("d2", "k1", "İletişim", 3.1),
    puan("d1", "k1", "Takım", 3),
    puan("d2", "k1", "Takım", 2.5),
    puan("d1", "k1", "Problem çözme", 2),
    puan("d2", "k1", "Problem çözme", 3),
  ];

  it("program, ekip ve katılımcı düzeyinde işaretler; geriledi ayrı", () => {
    const { isaretler } = ilerlemeIsaretle(girdi({ puanlar }));
    const ozet = isaretler.map((i) => `${i.duzey} ${i.yetkinlikAdi} ${i.tur}`);
    expect(ozet).toEqual([
      "program İletişim ilerleme_yok",
      "program Takım geriledi",
      "ekip İletişim ilerleme_yok",
      "ekip Takım geriledi",
      "katilimci İletişim ilerleme_yok",
      "katilimci Takım geriledi",
    ]);
    const k = isaretler.find(
      (i) => i.duzey === "katilimci" && i.yetkinlikAdi === "Takım",
    )!;
    expect(k).toMatchObject({
      donem: "d2",
      ekipId: "Ekip A",
      katilimciId: "k1",
      katilimciAdi: "K1",
      kaynak: "iki_donem",
      esik: 0.3,
      varsayilanEsik: true,
      degisim: -0.5,
    });
  });

  it("her yetkinlik kendi eşiğine göre; belirlenmiş eşik varsayılan değil", () => {
    const { isaretler } = ilerlemeIsaretle(
      girdi({
        puanlar,
        esikler: [
          { yetkinlikId: ILETISIM, esik: 0.05, degisti: "2026-12-12T10:00Z" },
          {
            yetkinlikId: PROBLEM,
            esik: 1.5,
            degisti: "2026-12-12T10:00Z",
          },
        ],
      }),
    );
    const program = isaretler.filter((i) => i.duzey === "program");
    expect(
      program.map((i) => [i.yetkinlikAdi, i.esik, i.varsayilanEsik]),
    ).toEqual([
      ["Problem çözme", 1.5, false],
      ["Takım", 0.3, true],
    ]);
  });

  it("eşik kimlikle aranır; işaretin yetkinlikId'si kimlik", () => {
    const { isaretler } = ilerlemeIsaretle(
      girdi({
        puanlar,
        esikler: [
          { yetkinlikId: TAKIM, esik: 0, degisti: "2026-12-12T10:00Z" },
        ],
      }),
    );
    const takim = isaretler.find(
      (i) => i.duzey === "program" && i.yetkinlikAdi === "Takım",
    )!;
    expect(takim).toMatchObject({
      yetkinlikId: TAKIM,
      esik: 0,
      varsayilanEsik: false,
    });
  });

  it("kimliği bilinmeyen yetkinlik varsayılan eşikle, ad kimlik yerine", () => {
    const { isaretler } = ilerlemeIsaretle(
      girdi({
        puanlar,
        yetkinlikKimlikleri: new Map(),
        esikler: [
          { yetkinlikId: TAKIM, esik: 0, degisti: "2026-12-12T10:00Z" },
        ],
      }),
    );
    const takim = isaretler.find(
      (i) => i.duzey === "program" && i.yetkinlikAdi === "Takım",
    )!;
    expect(takim).toMatchObject({
      yetkinlikId: "Takım",
      esik: 0.3,
      varsayilanEsik: true,
    });
  });

  it("eşik değişince yeniden çağrı yeni işaretleri verir", () => {
    const once = ilerlemeIsaretle(girdi({ puanlar, varsayilanEsik: 0.3 }));
    const sonra = ilerlemeIsaretle(girdi({ puanlar, varsayilanEsik: 0.05 }));
    expect(once.isaretler.some((i) => i.yetkinlikAdi === "İletişim")).toBe(
      true,
    );
    expect(sonra.isaretler.some((i) => i.yetkinlikAdi === "İletişim")).toBe(
      false,
    );
  });

  it("değişimi olmayan (tek dönemde puanı olan) yetkinlik işaretlenmez", () => {
    const { isaretler } = ilerlemeIsaretle(
      girdi({ puanlar: [puan("d2", "k1", "İletişim", 1)] }),
    );
    expect(isaretler).toEqual([]);
  });

  it("her dönem bir öncekiyle karşılaştırılır; E5-T07 ardışık dönemi sayar", () => {
    const veri = ilerlemeIsaretle(
      girdi({
        donemler: [D1, D2, D3],
        puanlar: [
          puan("d1", "k1", "İletişim", 3),
          puan("d2", "k1", "İletişim", 3.1),
          puan("d3", "k1", "İletişim", 3.2),
        ],
      }),
    );
    expect([...new Set(veri.isaretler.map((i) => i.donem))]).toEqual([
      "d2",
      "d3",
    ]);
    const guncel = guncelIsaretler({ donemler: ["d1", "d2", "d3"], ...veri });
    expect(guncel.every((i) => i.ardisikDonem === 2)).toBe(true);
  });

  it("kırılım işaretli konular için, 360 rater_type kodlarıyla", () => {
    const { kirilim } = ilerlemeIsaretle(
      girdi({
        puanlar: [
          puan("d1", "k1", "Takım", 3),
          puan("d2", "k1", "Takım", 2.5),
          puan("d1", "k1", "Takım", 3, "oz"),
          puan("d2", "k1", "Takım", 3.5, "oz"),
          puan("d1", "k1", "Takım", 3, "mentor"),
          puan("d2", "k1", "Takım", 2, "mentor"),
        ],
      }),
    );
    const kisi = kirilim.filter((k) => k.duzey === "katilimci");
    expect(kisi.map((k) => [k.degerlendirici, k.degisim])).toEqual([
      ["self", 0.5],
      ["teammate", null],
      ["mentor", -1],
      ["program_team", null],
    ]);
    expect(kisi.every((k) => k.donem === "d2" && k.esik === 0.3)).toBe(true);
  });

  it("öz puanı genel işareti etkilemez", () => {
    const { isaretler } = ilerlemeIsaretle(
      girdi({
        puanlar: [
          puan("d1", "k1", "Takım", 3),
          puan("d2", "k1", "Takım", 3.5),
          puan("d1", "k1", "Takım", 3, "oz"),
          puan("d2", "k1", "Takım", 1, "oz"),
        ],
      }),
    );
    expect(isaretler).toEqual([]);
  });
});

describe("ilerlemeIsaretle · dönem içi envanter", () => {
  const iterasyon: EnvanterIterasyonu = {
    iterasyonId: 1,
    ad: "İterasyon 1",
    katilimcilar: [
      {
        kisiId: "k1",
        ad: "K1",
        ekip: "Ekip A",
        yetkinlik: "İletişim",
        baslangic: 3,
        bitis: 2.8,
        fark: -0.2,
        beklenen: null,
      },
      {
        kisiId: "k2",
        ad: "K2",
        ekip: "Ekip A",
        yetkinlik: "İletişim",
        baslangic: null,
        bitis: 3,
        fark: null,
        beklenen: "Başlangıç envanteri bekleniyor",
      },
    ],
    ekipler: [
      {
        ekip: "Ekip A",
        yetkinlik: "İletişim",
        ortalama: 0.1,
        katilimciSayisi: 1,
      },
    ],
    program: [
      {
        yetkinlik: "İletişim",
        ortalama: 0.6,
        katilimciSayisi: 1,
        yon: "artis",
      },
    ],
  };

  it("katılımcı farkı, ekip ve program ortalaması kendi eşiğine göre işaretlenir", () => {
    const { isaretler, kirilim } = ilerlemeIsaretle(
      girdi({ donemler: [D1], envanter: [{ donem: "d1", iterasyon }] }),
    );
    expect(
      isaretler.map((i) => [i.duzey, i.katilimciId, i.tur, i.kaynak]),
    ).toEqual([
      ["ekip", null, "ilerleme_yok", "donem_ici_envanter"],
      ["katilimci", "k1", "geriledi", "donem_ici_envanter"],
    ]);
    expect(kirilim).toEqual([]);
  });
});
