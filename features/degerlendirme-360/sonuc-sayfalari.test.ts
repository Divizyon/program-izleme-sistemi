import { describe, expect, it } from "vitest";

import type {
  DonemGorunumu,
  IliskiGorunumu,
  KisiPuanSatiri,
} from "@/lib/degerlendirme-360/okuma";
import type {
  EnvanterIterasyonu,
  KatilimciEnvanteri,
} from "@/lib/envanter-ilerlemesi";

import {
  adAra,
  akranSayisi,
  bolumIlerlemeleri,
  degerlendirmeSayisi,
  ekipKarsilastirmasi,
  ekipListesi,
  envanterDegisimi,
  envanterOzeti,
  etiketliKisiSayisi,
  GENEL_PUAN,
  GIZLI_GUC,
  kimKimeOzeti,
  KOR_NOKTA,
  kisiEtiketleri,
  ozFarkiOzeti,
  puanBandi,
  puanDilimi,
  rolSatirlari,
  iterasyonluAd,
  seviyeDagilimi,
  yetkinlikAdi,
  yetkinlikSirasi,
} from "./sonuc-sayfalari";

function donem(ek: Partial<DonemGorunumu>): DonemGorunumu {
  return {
    donemId: "d1",
    baslik: "Sprint 6",
    kaynak: "system",
    sprintId: "6",
    sprintAdi: "Sprint 6",
    sprintBaslangic: null,
    sprintBitis: null,
    yayimTarihi: null,
    guncellenme: "2026-12-21T09:00:00Z",
    ekipSeviyeleri: [],
    kisiSeviyeleri: [],
    kisiPuanlari: [],
    rolSeviyeleri: [],
    ozFarklari: [],
    metinler: [],
    ...ek,
  };
}

const oz = (
  id: string,
  yetkinlik: string,
  fark: number | null,
  etiket: string | null,
) => ({
  katilimciId: id,
  katilimci: id,
  yetkinlik,
  oz: 3,
  akran: 3,
  mentor: 3,
  karsilastirma: fark === null ? null : 3,
  fark,
  etiket,
  gizli: fark === null,
});

function puan(
  id: string,
  ekip: string,
  ek: Partial<KisiPuanSatiri["puanlar"]> = {},
): KisiPuanSatiri {
  return {
    katilimciId: id,
    ekip,
    katilimci: id,
    teknikAlan: null,
    puanlar: {
      self_score: null,
      teammate_score: null,
      mentor_score: null,
      program_team_score: null,
      baseline_inventory_score: null,
      end_inventory_score: null,
      technical_score: null,
      overall_score: null,
      ...ek,
    },
    envanterFarki: null,
  };
}

function iliski(
  degerlendirenId: string,
  degerlendirilenId: string,
  turKodu: string,
  ortalama: number | null,
): IliskiGorunumu {
  return {
    donemId: "d1",
    donem: "Sprint 6",
    degerlendirenId,
    degerlendiren: degerlendirenId,
    degerlendirilenId,
    degerlendirilen: degerlendirilenId,
    turKodu,
    tur: turKodu,
    ortalama,
    yetkinlikPuanlari: [
      { yetkinlik: "İletişim", puan: ortalama, yanitSayisi: 1 },
    ],
  };
}

describe("öz algı sayıları", () => {
  const donemler = [
    donem({
      ozFarklari: [
        oz("ali", "İletişim", 1.2, KOR_NOKTA),
        oz("ali", "Sahiplik", 1.5, KOR_NOKTA),
        oz("ali", "Teknik", -1.1, GIZLI_GUC),
        oz("buse", "İletişim", 0.2, null),
        oz("can", "İletişim", null, null),
      ],
    }),
  ];

  it("kişi bir etikette bir kez sayılır", () => {
    expect(etiketliKisiSayisi(donemler, KOR_NOKTA)).toBe(1);
    expect(etiketliKisiSayisi(donemler, GIZLI_GUC)).toBe(1);
    expect(kisiEtiketleri(donemler).get("ali")).toEqual([GIZLI_GUC, KOR_NOKTA]);
  });

  it("her kişi × yetkinlik tek kutuda: etiket 360'tan, farkı olmayan hesaplanamadı", () => {
    expect(ozFarkiOzeti(donemler)).toEqual({
      korNokta: 2,
      gizliGuc: 1,
      uyumlu: 1,
      hesaplanamadi: 1,
    });
  });
});

describe("envanter", () => {
  const k = (
    kisiId: string,
    bolum: string,
    baslangic: number | null,
    bitis: number | null,
  ): KatilimciEnvanteri => ({
    kisiId,
    ad: kisiId,
    ekip: null,
    bolum,
    baslangic,
    bitis,
    fark: baslangic === null || bitis === null ? null : bitis - baslangic,
    beklenen: null,
  });
  const iterasyon: EnvanterIterasyonu = {
    iterasyonId: 1,
    ad: "Güz",
    ekipler: [],
    program: [],
    katilimcilar: [
      k("ali", "İş birliği", 2, 4),
      k("ali", "Öz yönetim", 3, 3),
      k("buse", "İş birliği", 3, 2),
      k("can", "İş birliği", 5, null),
    ],
  };

  it("önce kişinin, sonra kişilerin ortalaması; farkı olmayan girmez", () => {
    expect(envanterOzeti(iterasyon)).toEqual({
      ortalama: 0,
      artan: 1,
      sabit: 0,
      azalan: 1,
    });
    expect(envanterOzeti(null).ortalama).toBeNull();
  });

  it("bölümde yalnız iki envanteri de olanlar", () => {
    expect(bolumIlerlemeleri(iterasyon)[0]).toEqual({
      bolum: "İş birliği",
      baslangic: 2.5,
      bitis: 3,
      fark: 0.5,
      artan: 1,
      sabit: 0,
      azalan: 1,
    });
  });

  it("kişi tablosunda fark = bitiş − başlangıç; biri yoksa boş", () => {
    const p = (b: number | null, e: number | null) =>
      envanterDegisimi(
        puan("ali", "Kuzey", {
          baseline_inventory_score: b,
          end_inventory_score: e,
        }),
      );
    expect(p(3, 4)).toBe(1);
    expect(p(3, null)).toBeNull();
  });
});

describe("seviye dağılımı", () => {
  it("bant sınırı üst banda girer", () => {
    expect([2.99, 3, 3.99, 4].map((p) => puanBandi(p).ad)).toEqual([
      "Gelişmeli",
      "Yeterli",
      "Yeterli",
      "Güçlü",
    ]);
  });

  it("yetkinlikte 360'ın seviyesi, genel puanda bant; en yüksek başta", () => {
    const seviye = (id: string, ad: string, sira: number) => ({
      ekip: "Kuzey",
      katilimciId: id,
      katilimci: id,
      yetkinlik: "İletişim",
      seviye: ad,
      sira,
      puan: 1,
      ekipPuani: null,
    });
    const donemler = [
      donem({
        kisiSeviyeleri: [
          seviye("ali", "Gelişmeli", 1),
          seviye("buse", "Örnek", 4),
          seviye("can", "Örnek", 4),
        ],
        kisiPuanlari: [
          puan("ali", "Kuzey", { overall_score: 4.5 }),
          puan("buse", "Kuzey"),
        ],
      }),
    ];
    const d = seviyeDagilimi(donemler, "İletişim");
    expect(d.seviyeler.map((s) => s.ad)).toEqual(["Örnek", "Gelişmeli"]);
    expect(d.ekipler).toEqual([{ ekip: "Kuzey", kisi: 3, sayilar: [2, 1] }]);
    expect(seviyeDagilimi(donemler, GENEL_PUAN).ekipler).toEqual([
      { ekip: "Kuzey", kisi: 1, sayilar: [1, 0, 0] },
    ]);
  });
});

describe("kim kime", () => {
  const iliskiler = [
    iliski("buse", "ali", "teammate", 3),
    iliski("ali", "ali", "self", 4),
    iliski("mentor", "ali", "mentor", 2),
    iliski("ali", "buse", "teammate", 5),
  ];

  it("yapılan akran ve mentor değerlendirmesi, beklenen ekip başına n × n", () => {
    const d = [
      donem({ kisiPuanlari: [puan("ali", "Kuzey"), puan("buse", "Kuzey")] }),
    ];
    expect(degerlendirmeSayisi(d, iliskiler)).toEqual({
      yapilan: 3,
      beklenen: 4,
      oran: 75,
    });
    expect(degerlendirmeSayisi([], []).oran).toBeNull();
  });

  it("aldığı: kendisi başta, diğerlerinin ortalamasına girmez", () => {
    const o = kimKimeOzeti(iliskiler, "ali", "aldigi", "hepsi");
    expect(o.satirlar.map((i) => i.turKodu)).toEqual([
      "self",
      "teammate",
      "mentor",
    ]);
    expect(o).toMatchObject({ oz: 4, digerleri: 2.5, fark: 1.5, kisi: 2 });
  });

  it("değerlendirici süzgeci ve verdiği yönü", () => {
    expect(kimKimeOzeti(iliskiler, "ali", "aldigi", "mentor")).toMatchObject({
      digerleri: 2,
      kisi: 1,
    });
    const v = kimKimeOzeti(iliskiler, "ali", "verdigi", "teammate");
    expect(v.satirlar.map((i) => i.degerlendirilenId)).toEqual(["buse"]);
    expect(v.digerleri).toBe(5);
    expect(akranSayisi(iliskiler, "ali")).toBe(1);
  });
});

it("role göre satır: rol yoksa boş hücre, ekibi puan satırından", () => {
  const donemler = [
    donem({
      kisiPuanlari: [puan("ali", "Kuzey")],
      rolSeviyeleri: [
        {
          katilimciId: "ali",
          katilimci: "ali",
          yetkinlik: "İletişim",
          rol: "Kendisi",
          puan: 2.5,
          seviye: "Düşük",
          seviyeSirasi: 1,
        },
      ],
    }),
  ];
  expect(rolSatirlari(donemler, "İletişim")).toEqual([
    {
      id: "ali",
      ad: "ali",
      ekip: "Kuzey",
      oz: { puan: 2.5, seviye: "Düşük", sira: 1 },
      akran: null,
      mentor: null,
    },
  ]);
});

it("arama Türkçe büyük/küçük harfe bakmaz", () => {
  expect(adAra([{ ad: "İrem" }, { ad: "Can" }], "ir")).toEqual([
    { ad: "İrem" },
  ]);
});

describe("ekipListesi", () => {
  const PROGRAM = ["Divizyon Günlüğü", "Marketplace", "Program İzleme"];

  it("sonucu olmayan program ekibini de listeler, sonucu olanla açılır", () => {
    expect(ekipListesi(PROGRAM, ["Seed", "Marketplace"])).toEqual({
      ekipler: [...PROGRAM, "Seed"],
      varsayilan: "Marketplace",
    });
  });

  it("hiç sonuç yoksa ilk ekiple, hiç ekip yoksa boş açılır", () => {
    expect(ekipListesi(PROGRAM, []).varsayilan).toBe("Divizyon Günlüğü");
    expect(ekipListesi([], []).varsayilan).toBeNull();
  });
});

it("ekipKarsilastirmasi: ekip sütunları; sonucu olmayan seçili ekipte fark yok", () => {
  const o = (deger: number) => ({ deger, sayi: 1 });
  const tur = (d: number) => ({
    toplam: o(d),
    oz: o(d),
    akran: o(d),
    mentor: o(d),
  });
  const sonuc = {
    program: {
      yetkinlikler: [{ id: "1", ad: "İletişim", turler: tur(3) }],
      genel: tur(4),
    },
    ekipler: [
      {
        ekip: "Günlük",
        yetkinlikler: [{ id: "1", ad: "İletişim", turler: tur(3.5) }],
        genel: tur(3),
      },
    ],
  } as unknown as Parameters<typeof ekipKarsilastirmasi>[0];
  const [iletisim, genel] = [
    new Map([["Günlük", 3.5]]),
    new Map([["Günlük", 3]]),
  ];
  expect(ekipKarsilastirmasi(sonuc, "Marketplace")).toEqual([
    { ad: "İletişim", ekip: null, program: 3, fark: null, ekipler: iletisim },
    { ad: GENEL_PUAN, ekip: null, program: 4, fark: null, ekipler: genel },
  ]);
  expect(ekipKarsilastirmasi(sonuc, "Günlük")).toEqual([
    { ad: "İletişim", ekip: 3.5, program: 3, fark: 0.5, ekipler: iletisim },
    { ad: GENEL_PUAN, ekip: 3, program: 4, fark: -1, ekipler: genel },
  ]);
});

describe("ekrandaki adlar (PO, 23 Aralık)", () => {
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

  it("dönem adında Sprint yerine İterasyon", () => {
    expect(
      [
        "Sprint 5",
        "Hazırlık Sprinti 3",
        "Demo · Sprint 1",
        "Bitiş envanteri",
      ].map(iterasyonluAd),
    ).toEqual([
      "İterasyon 5",
      "Hazırlık İterasyonu 3",
      "Demo · İterasyon 1",
      "Bitiş envanteri",
    ]);
  });
});

it("puanDilimi: alt sınır dilime dahil", () => {
  expect([1, 1.99, 2, 2.99, 3, 3.99, 4, 4.49, 4.5, 5].map(puanDilimi)).toEqual([
    0, 0, 1, 1, 2, 2, 3, 3, 4, 4,
  ]);
});
