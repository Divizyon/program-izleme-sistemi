import { describe, expect, it } from "vitest";

import type { OzFarkiSatiri } from "@/lib/degerlendirme-360/ek-gorunumler";
import {
  KATILIMCI_DETAYI_METINLERI as M,
  katilimciDetayi,
  katilimciSecenekleri,
  ozAlgiSatiri,
} from "./katilimci-detayi";
import type {
  DonemGorunumu,
  IliskiGorunumu,
  KisiPuanSatiri,
} from "@/lib/degerlendirme-360/okuma";

const PUANSIZ: KisiPuanSatiri["puanlar"] = {
  self_score: null,
  teammate_score: null,
  mentor_score: null,
  program_team_score: null,
  baseline_inventory_score: null,
  end_inventory_score: null,
  technical_score: null,
  overall_score: null,
};

function puanSatiri(ek: Partial<KisiPuanSatiri>): KisiPuanSatiri {
  return {
    katilimciId: "buse",
    ekip: "Kuzey",
    katilimci: "Buse Öztürk",
    teknikAlan: null,
    puanlar: PUANSIZ,
    akranEsigiAltinda: false,
    envanterFarki: null,
    ...ek,
  };
}

function ozFarki(ek: Partial<OzFarkiSatiri>): OzFarkiSatiri {
  return {
    katilimciId: "buse",
    katilimci: "Buse Öztürk",
    yetkinlik: "İletişim",
    oz: 4.5,
    akran: 3,
    mentor: 3.5,
    karsilastirma: 3.3,
    fark: 1.2,
    etiket: "Kör nokta",
    gizli: false,
    ...ek,
  };
}

function donem(ek: Partial<DonemGorunumu>): DonemGorunumu {
  return {
    donemId: "d1",
    baslik: "Sprint 3 · Kuzey",
    kaynak: "system",
    sprintId: "3",
    sprintAdi: "Sprint 3",
    sprintBaslangic: null,
    sprintBitis: null,
    yayimTarihi: null,
    guncellenme: "2026-12-08T09:00:00Z",
    ekipSeviyeleri: [],
    kisiSeviyeleri: [],
    kisiPuanlari: [],
    rolSeviyeleri: [],
    ozFarklari: [],
    metinler: [],
    ...ek,
  };
}

function iliski(ek: Partial<IliskiGorunumu>): IliskiGorunumu {
  return {
    donemId: "d1",
    donem: "Sprint 3 · Kuzey",
    degerlendirenId: "ali",
    degerlendiren: "Ali Kaya",
    degerlendirilenId: "buse",
    degerlendirilen: "Buse Öztürk",
    turKodu: "teammate",
    tur: "Ekip arkadaşı",
    ortalama: 3,
    yetkinlikPuanlari: [],
    ...ek,
  };
}

const BUSE_DONEMI = donem({
  kisiPuanlari: [
    puanSatiri({
      puanlar: {
        ...PUANSIZ,
        self_score: 4.5,
        teammate_score: 3,
        mentor_score: 3.5,
        program_team_score: 3.25,
        overall_score: 3.4,
      },
    }),
    puanSatiri({
      katilimciId: "ali",
      katilimci: "Ali Kaya",
      puanlar: { ...PUANSIZ, self_score: 4, mentor_score: 3 },
      akranEsigiAltinda: true,
    }),
  ],
  kisiSeviyeleri: [
    {
      ekip: "Kuzey",
      katilimciId: "buse",
      katilimci: "Buse Öztürk",
      yetkinlik: "Takım çalışması",
      seviye: "Gelişiyor",
      sira: 2,
      puan: 3.1,
      ekipPuani: null,
    },
    {
      ekip: "Kuzey",
      katilimciId: "buse",
      katilimci: "Buse Öztürk",
      yetkinlik: "İletişim",
      seviye: "Yeterli",
      sira: 3,
      puan: 3.6,
      ekipPuani: null,
    },
  ],
  ozFarklari: [
    ozFarki({}),
    ozFarki({
      yetkinlik: "Takım çalışması",
      oz: 2,
      karsilastirma: 3.5,
      fark: -1.5,
      etiket: "Gizli güç",
    }),
    ozFarki({
      katilimciId: "ali",
      katilimci: "Ali Kaya",
      akran: null,
      karsilastirma: null,
      fark: null,
      etiket: null,
      gizli: true,
    }),
  ],
  metinler: [
    {
      katilimciId: "buse",
      katilimci: "Buse Öztürk",
      rol: "Mentor",
      yetkinlik: "İletişim",
      soru: "Güçlü yönü?",
      metin: "Açık iletişim",
      gizli: false,
    },
    {
      katilimciId: "ali",
      katilimci: "Ali Kaya",
      rol: "Mentor",
      yetkinlik: "İletişim",
      soru: "Güçlü yönü?",
      metin: "Başkasının metni",
      gizli: false,
    },
  ],
});

describe("katılımcı seçenekleri", () => {
  it("seçili dönemlerde sonucu olan katılımcılar, ada göre bir kez", () => {
    expect(katilimciSecenekleri([BUSE_DONEMI])).toEqual([
      { id: "ali", ad: "Ali Kaya", ekip: "Kuzey" },
      { id: "buse", ad: "Buse Öztürk", ekip: "Kuzey" },
    ]);
  });

  it("dönem yoksa boş", () => {
    expect(katilimciSecenekleri([])).toEqual([]);
  });
});

describe("katılımcı puanları", () => {
  it("değerlendirici türüne göre puanlar ve genel dönem puanı ayrı alanlarda", () => {
    const d = katilimciDetayi([BUSE_DONEMI], null, "buse")!;
    expect(d.turPuanlari).toEqual([
      { ad: "Öz", puan: { tur: "deger", deger: 4.5 } },
      { ad: "Akran (ekip arkadaşı)", puan: { tur: "deger", deger: 3 } },
      { ad: "Mentor", puan: { tur: "deger", deger: 3.5 } },
      { ad: "Program yürütücüsü", puan: { tur: "deger", deger: 3.25 } },
    ]);
    expect(d.genelPuan).toEqual({ tur: "deger", deger: 3.4 });
    expect(d.yetkinlikPuanlari).toEqual([
      { yetkinlik: "İletişim", seviye: "Yeterli", puan: 3.6 },
      { yetkinlik: "Takım çalışması", seviye: "Gelişiyor", puan: 3.1 },
    ]);
  });

  it("akran eşiği altında akran ve genel puan 'Akran sayısı yetersiz'; öz, mentor ve program yürütücüsü görünür", () => {
    const d = katilimciDetayi([BUSE_DONEMI], null, "ali")!;
    expect(d.akranEsigiAltinda).toBe(true);
    expect(d.turPuanlari.map((t) => t.puan)).toEqual([
      { tur: "deger", deger: 4 },
      { tur: "akranYetersiz" },
      { tur: "deger", deger: 3 },
      { tur: "yok" },
    ]);
    expect(d.genelPuan).toEqual({ tur: "akranYetersiz" });
  });

  it("öz farkı görünümü eşik altı derse puan satırı olmasa da akran alanı yetersiz yazar", () => {
    const d = katilimciDetayi(
      [donem({ ozFarklari: [ozFarki({ gizli: true })] })],
      null,
      "buse",
    )!;
    expect(d.turPuanlari[1]?.puan).toEqual({ tur: "akranYetersiz" });
    expect(d.genelPuan).toEqual({ tur: "akranYetersiz" });
  });

  it("katılımcının satırı yoksa null", () => {
    expect(katilimciDetayi([BUSE_DONEMI], null, "yok")).toBeNull();
  });

  it("yalnız seçilen katılımcının açık uçlu cevapları", () => {
    const d = katilimciDetayi([BUSE_DONEMI], null, "buse")!;
    expect(d.metinler.map((m) => m.metin)).toEqual(["Açık iletişim"]);
  });
});

describe("öz algı", () => {
  it("öz puan, diğerlerinin ortalaması, fark ve 360'ın etiketi", () => {
    const d = katilimciDetayi([BUSE_DONEMI], null, "buse")!;
    expect(d.ozAlgi).toEqual([
      {
        yetkinlik: "İletişim",
        oz: 4.5,
        digerleri: 3.3,
        fark: 1.2,
        etiket: "Kör nokta",
        neden: null,
      },
      {
        yetkinlik: "Takım çalışması",
        oz: 2,
        digerleri: 3.5,
        fark: -1.5,
        etiket: "Gizli güç",
        neden: null,
      },
    ]);
  });

  it("etiket yeniden hesaplanmaz: 360 etiket vermediyse fark 1,0'ı geçse de etiket yok", () => {
    const s = ozAlgiSatiri(ozFarki({ fark: 1.4, etiket: null }));
    expect(s).toMatchObject({ fark: 1.4, etiket: null, neden: null });
  });

  it("fark 1,0'dan küçükse etiket yok, 'yeterli' gibi bir değer yazılmaz", () => {
    const s = ozAlgiSatiri(ozFarki({ fark: 0.4, etiket: null }));
    expect(s.etiket).toBeNull();
    expect(s.neden).toBeNull();
  });

  it("akran eşiği altında diğerleri, fark ve etiket gösterilmez; nedeni yazılır; öz görünür", () => {
    const s = ozAlgiSatiri(
      ozFarki({ gizli: true, karsilastirma: 3.3, fark: 1.2 }),
    );
    expect(s).toEqual({
      yetkinlik: "İletişim",
      oz: 4.5,
      digerleri: null,
      fark: null,
      etiket: null,
      neden: M.akranYetersiz,
    });
  });

  it("öz değerlendirme gelmediyse etiket çıkmaz ve nedeni yazılır", () => {
    const s = ozAlgiSatiri(ozFarki({ oz: null }));
    expect(s).toMatchObject({ fark: null, etiket: null, neden: M.ozYok });
  });

  it("diğerlerinin verisi gelmediyse etiket çıkmaz ve nedeni yazılır", () => {
    const s = ozAlgiSatiri(ozFarki({ karsilastirma: null }));
    expect(s).toMatchObject({
      fark: null,
      etiket: null,
      neden: M.digerleriYok,
    });
  });

  it("360 farkı vermediyse etiket çıkmaz", () => {
    const s = ozAlgiSatiri(ozFarki({ fark: null }));
    expect(s).toMatchObject({ etiket: null, neden: M.farkYok });
  });
});

describe("kim kime", () => {
  const ILISKILER = [
    iliski({
      degerlendiren: "Ceren Ak",
      ortalama: 3.5,
      yetkinlikPuanlari: [
        { yetkinlik: "İletişim", puan: 3.5, yanitSayisi: 2 },
        { yetkinlik: "Takım çalışması", puan: 3.5, yanitSayisi: 2 },
      ],
    }),
    iliski({
      degerlendiren: "Buse Öztürk",
      turKodu: "self",
      tur: "Kendisi",
      ortalama: 4.5,
      yetkinlikPuanlari: [{ yetkinlik: "İletişim", puan: 4.5, yanitSayisi: 2 }],
    }),
    iliski({
      degerlendiren: "Deniz Mentor",
      turKodu: "mentor",
      tur: "Mentor",
      ortalama: 3,
      yetkinlikPuanlari: [{ yetkinlik: "İletişim", puan: 3, yanitSayisi: 1 }],
    }),
    // Başka katılımcıya verilen puan.
    iliski({
      degerlendirilenId: "ali",
      degerlendirilen: "Ali Kaya",
      degerlendiren: "Buse Öztürk",
      yetkinlikPuanlari: [{ yetkinlik: "İletişim", puan: 2, yanitSayisi: 1 }],
    }),
  ];

  it("her yetkinlikte hangi değerlendiricinin hangi puanı verdiği; tür sırasıyla", () => {
    const d = katilimciDetayi([BUSE_DONEMI], ILISKILER, "buse")!;
    expect(d.kimKime).toEqual([
      {
        yetkinlik: "İletişim",
        satirlar: [
          { degerlendiren: "Buse Öztürk", tur: "Kendisi", puan: 4.5 },
          { degerlendiren: "Ceren Ak", tur: "Ekip arkadaşı", puan: 3.5 },
          { degerlendiren: "Deniz Mentor", tur: "Mentor", puan: 3 },
        ],
      },
      {
        yetkinlik: "Takım çalışması",
        satirlar: [
          { degerlendiren: "Ceren Ak", tur: "Ekip arkadaşı", puan: 3.5 },
        ],
      },
    ]);
    expect(d.degerlendirenler?.map((r) => r.degerlendiren)).toEqual([
      "Buse Öztürk",
      "Ceren Ak",
      "Deniz Mentor",
    ]);
  });

  it("akran eşiği kim kime görünümünde uygulanmaz", () => {
    const d = katilimciDetayi(
      [BUSE_DONEMI],
      [
        iliski({
          degerlendirilenId: "ali",
          degerlendirilen: "Ali Kaya",
          yetkinlikPuanlari: [
            { yetkinlik: "İletişim", puan: 2.5, yanitSayisi: 1 },
          ],
        }),
      ],
      "ali",
    )!;
    expect(d.akranEsigiAltinda).toBe(true);
    expect(d.kimKime?.[0]?.satirlar[0]?.puan).toBe(2.5);
  });

  it("ilişki yetkisi yoksa (Direktörlük değil) kim kime yok", () => {
    const d = katilimciDetayi([BUSE_DONEMI], null, "buse")!;
    expect(d.kimKime).toBeNull();
    expect(d.degerlendirenler).toBeNull();
  });
});
