import { describe, expect, it } from "vitest";

import type { OkunanUyari } from "@/lib/uyari-kayit";

import {
  acikUyarilar,
  degerEsikMetni,
  ekipAdi,
  ekipSecenekleri,
  gecmisUyarilar,
  hesaplanamadiMetni,
  hesaplanamayanTurler,
  kararNotuBilgisi,
  katilimciKimlikleri,
  kaynakBaglantisi,
  notYazanKimlikleri,
  konuAdi,
  okunandanUyari,
  suz,
  suzmeCoz,
  turAdi,
  uyariVerisiOlustur,
  type Suzme,
  type Uyari,
  type UyariTuru,
} from "./liste";

const OKUNAN: OkunanUyari = {
  id: "7",
  tur: "talep_yanit_bekliyor",
  konu: { tur: "ekip", id: "12" },
  ekipRef: "12",
  aciklama: "10 günü aşan 2 talep yanıt bekliyor",
  deger: 2,
  esik: 10,
  baglanti: "/program?ekip=12",
  ilkGorulme: "2026-12-14T09:00:00+00:00",
  sonGorulme: "2026-12-14T15:00:00+00:00",
  durum: "acik",
  kapanma: null,
  kapanmaNedeni: null,
  kararDurumu: "pending",
  kararNotu: null,
};

function uyari(ozellik: Partial<Uyari>): Uyari {
  return {
    id: 1,
    tur: "talep_yanit_bekliyor",
    konuTuru: "ekip",
    konuId: "12",
    ekip: "12",
    aciklama: "açıklama",
    deger: 2,
    esik: 10,
    kaynak: "/program",
    acilma: new Date("2026-12-14T09:00:00Z"),
    sonGorulme: new Date("2026-12-14T15:00:00Z"),
    kapanma: null,
    kapanmaNedeni: null,
    kararDurumu: "pending",
    kararNotu: null,
    ...ozellik,
  };
}

const TURLER: UyariTuru[] = [
  { anahtar: "talep_yanit_bekliyor", ad: "Talep yanıt bekliyor", acik: true },
  {
    anahtar: "donemlik_ilerleme_yok",
    ad: "Birden fazla dönem ilerleme yok",
    acik: false,
  },
];

describe("okunandanUyari", () => {
  it("E7-T01'in okuduğu uyarıyı ekran biçimine çevirir", () => {
    const u = okunandanUyari(OKUNAN);
    expect(u).toMatchObject({
      id: 7,
      tur: "talep_yanit_bekliyor",
      konuTuru: "ekip",
      konuId: "12",
      ekip: "12",
      deger: 2,
      esik: 10,
      kaynak: "/program?ekip=12",
      kapanma: null,
      kararDurumu: "pending",
    });
    expect(u?.acilma.toISOString()).toBe("2026-12-14T09:00:00.000Z");
  });

  it("zamanı bozuk uyarı gösterilmez", () => {
    expect(okunandanUyari({ ...OKUNAN, ilkGorulme: "dün" })).toBeNull();
    expect(
      okunandanUyari({ ...OKUNAN, durum: "kapali", kapanma: "yarın" }),
    ).toBeNull();
  });

  it("boş ekip yok sayılır", () => {
    expect(okunandanUyari({ ...OKUNAN, ekipRef: "  " })?.ekip).toBeNull();
    expect(okunandanUyari({ ...OKUNAN, ekipRef: null })?.ekip).toBeNull();
  });

  it("kapanan uyarının zamanı ve nedeni okunur", () => {
    const u = okunandanUyari({
      ...OKUNAN,
      durum: "kapali",
      kapanma: "2026-12-14T16:00:00+00:00",
      kapanmaNedeni: "type_disabled",
    });
    expect(u?.kapanma?.toISOString()).toBe("2026-12-14T16:00:00.000Z");
    expect(u?.kapanmaNedeni).toBe("type_disabled");
  });
});

describe("uyariVerisiOlustur", () => {
  it("açık ve geçmişi birleştirir; türler, son hesaplama ve son başarılı", () => {
    const veri = uyariVerisiOlustur(
      {
        durum: "tamam",
        acik: [OKUNAN],
        gecmis: [
          {
            ...OKUNAN,
            id: "3",
            durum: "kapali",
            kapanma: "2026-12-13T10:00:00+00:00",
            kapanmaNedeni: "resolved",
          },
        ],
        turler: [
          {
            kod: "talep_yanit_bekliyor",
            ad: "Talep yanıt bekliyor",
            acik: true,
          },
        ],
        sonHesaplama: {
          zaman: "2026-12-14T15:00:00+00:00",
          hataliTurler: ["talep_yanit_bekliyor"],
        },
        sonBasarili: { talep_yanit_bekliyor: "2026-12-14T12:05:00+00:00" },
      },
      new Map([["12", "Çınar"]]),
    );
    expect(veri.uyarilar.map((u) => u.id)).toEqual([7, 3]);
    expect(veri.turler).toEqual([
      {
        anahtar: "talep_yanit_bekliyor",
        ad: "Talep yanıt bekliyor",
        acik: true,
      },
    ]);
    expect(veri.sonHesaplama?.zaman.toISOString()).toBe(
      "2026-12-14T15:00:00.000Z",
    );
    expect(veri.sonBasarili.get("talep_yanit_bekliyor")?.toISOString()).toBe(
      "2026-12-14T12:05:00.000Z",
    );
    expect(veri.ekipAdlari.get("12")).toBe("Çınar");
    expect(veri.kisiAdlari.size).toBe(0);
  });

  it("katılımcı adları verilirse veriye geçer", () => {
    const veri = uyariVerisiOlustur(
      {
        durum: "tamam",
        acik: [],
        gecmis: [],
        turler: [],
        sonHesaplama: null,
        sonBasarili: {},
      },
      new Map(),
      new Map([["u-1", "Ayşe Yılmaz"]]),
    );
    expect(veri.kisiAdlari.get("u-1")).toBe("Ayşe Yılmaz");
  });

  it("hiç hesaplama yoksa son hesaplama boş", () => {
    const veri = uyariVerisiOlustur(
      {
        durum: "tamam",
        acik: [],
        gecmis: [],
        turler: [],
        sonHesaplama: null,
        sonBasarili: {},
      },
      new Map(),
    );
    expect(veri.sonHesaplama).toBeNull();
    expect(veri.sonBasarili.size).toBe(0);
  });
});

describe("katilimciKimlikleri", () => {
  it("açık ve geçmişteki katılımcı uyarılarının kimlikleri, tekil", () => {
    const katilimci = (id: string, kisi: string): OkunanUyari => ({
      ...OKUNAN,
      id,
      konu: { tur: "katilimci", id: kisi },
    });
    expect(
      katilimciKimlikleri({
        durum: "tamam",
        acik: [katilimci("1", "u-1"), OKUNAN, katilimci("2", "u-2")],
        gecmis: [katilimci("3", "u-1")],
        turler: [],
        sonHesaplama: null,
        sonBasarili: {},
      }),
    ).toEqual(["u-1", "u-2"]);
  });
});

describe("konuAdi", () => {
  const veri = {
    ekipAdlari: new Map([["12", "Çınar"]]),
    kisiAdlari: new Map([["u-1", "Ayşe Yılmaz"]]),
  };

  it("katılımcıda kişinin adı; adı yoksa null", () => {
    expect(konuAdi({ konuTuru: "katilimci", konuId: "u-1" }, veri)).toBe(
      "Ayşe Yılmaz",
    );
    expect(konuAdi({ konuTuru: "katilimci", konuId: "u-9" }, veri)).toBeNull();
    expect(
      konuAdi(
        { konuTuru: "katilimci", konuId: "u-1" },
        { ...veri, kisiAdlari: new Map() },
      ),
    ).toBeNull();
  });

  it("ekipte ekibin adı; etkinlikte null", () => {
    expect(konuAdi({ konuTuru: "ekip", konuId: "12" }, veri)).toBe("Çınar");
    expect(konuAdi({ konuTuru: "etkinlik", konuId: "5" }, veri)).toBeNull();
  });
});

describe("suzmeCoz", () => {
  it("dört alanı adresten okur", () => {
    expect(
      suzmeCoz({
        tur: "talep_yanit_bekliyor",
        ekip: ["12", "13"],
        konu: "katilimci",
        karar: "decided",
      }),
    ).toEqual({
      tur: "talep_yanit_bekliyor",
      ekip: "12",
      konu: "katilimci",
      karar: "decided",
    });
  });

  it("boş ve bilinmeyen değerler süzmez", () => {
    expect(suzmeCoz({ tur: " ", konu: "sprint", karar: "toString" })).toEqual({
      tur: null,
      ekip: null,
      konu: null,
      karar: null,
    });
  });
});

describe("suz", () => {
  const liste = [
    uyari({ id: 1 }),
    uyari({ id: 2, tur: "donemlik_ilerleme_yok", konuTuru: "katilimci" }),
    uyari({ id: 3, ekip: "13", kararDurumu: "decided" }),
    uyari({ id: 4, konuTuru: "etkinlik", ekip: null }),
  ];
  const hepsi: Suzme = { tur: null, ekip: null, konu: null, karar: null };

  it("süzme yoksa hepsi", () => {
    expect(suz(liste, hepsi).map((u) => u.id)).toEqual([1, 2, 3, 4]);
  });

  it("türe, ekibe, konu türüne ve karar durumuna göre", () => {
    const ids = (s: Partial<Suzme>) =>
      suz(liste, { ...hepsi, ...s }).map((u) => u.id);
    expect(ids({ tur: "donemlik_ilerleme_yok" })).toEqual([2]);
    expect(ids({ ekip: "13" })).toEqual([3]);
    expect(ids({ konu: "etkinlik" })).toEqual([4]);
    expect(ids({ karar: "decided" })).toEqual([3]);
    expect(ids({ ekip: "12", konu: "ekip" })).toEqual([1]);
  });
});

describe("sıralama", () => {
  const liste = [
    uyari({ id: 1, acilma: new Date("2026-12-10T10:00:00Z") }),
    uyari({ id: 2, acilma: new Date("2026-12-14T10:00:00Z") }),
    uyari({ id: 3, acilma: new Date("2026-12-14T10:00:00Z") }),
    uyari({
      id: 4,
      acilma: new Date("2026-12-01T10:00:00Z"),
      kapanma: new Date("2026-12-05T10:00:00Z"),
      kapanmaNedeni: "resolved",
    }),
    uyari({
      id: 5,
      acilma: new Date("2026-12-02T10:00:00Z"),
      kapanma: new Date("2026-12-12T10:00:00Z"),
      kapanmaNedeni: "type_disabled",
    }),
  ];

  it("açık uyarılar en yeniden eskiye; aynı anda açılanlarda yeni kayıt önce", () => {
    expect(acikUyarilar(liste).map((u) => u.id)).toEqual([3, 2, 1]);
  });

  it("kapananlar yalnızca geçmişte, en son kapanan önce", () => {
    expect(gecmisUyarilar(liste).map((u) => u.id)).toEqual([5, 4]);
    expect(acikUyarilar(liste).some((u) => u.kapanma !== null)).toBe(false);
  });
});

describe("metinler", () => {
  it("ekip adı ortak.squads'tan; bulunamazsa kimliğiyle", () => {
    expect(ekipAdi(new Map([["1", "Çınar"]]), "1")).toBe("Çınar");
    expect(ekipAdi(new Map(), "7")).toBe("Ekip 7");
  });

  it("ekip seçenekleri tekil ve ada göre Türkçe alfabetik", () => {
    expect(
      ekipSecenekleri(
        [
          uyari({ ekip: "1" }),
          uyari({ ekip: "3" }),
          uyari({ ekip: "1" }),
          uyari({ ekip: "2" }),
          uyari({ ekip: "9" }),
          uyari({ ekip: null }),
        ],
        new Map([
          ["1", "Çınar"],
          ["2", "Defne"],
          ["3", "Zeytin"],
        ]),
      ),
    ).toEqual([
      { id: "1", ad: "Çınar" },
      { id: "2", ad: "Defne" },
      { id: "9", ad: "Ekip 9" },
      { id: "3", ad: "Zeytin" },
    ]);
  });

  it("tür adı ayarlardan; bilinmeyen tür anahtarıyla", () => {
    expect(turAdi(TURLER, "talep_yanit_bekliyor")).toBe("Talep yanıt bekliyor");
    expect(turAdi(TURLER, "yeni_tur")).toBe("yeni_tur");
  });

  it("değer / eşik; eşik boşsa yalnız değer", () => {
    expect(degerEsikMetni({ deger: 2, esik: 10 })).toBe("2 / 10");
    expect(degerEsikMetni({ deger: 37.5, esik: 80 })).toBe("37,5 / 80");
    expect(degerEsikMetni({ deger: 2, esik: null })).toBe("2");
    expect(degerEsikMetni({ deger: null, esik: 10 })).toBe("— / 10");
  });

  it("kaynak bağlantısı yalnızca uygulama içi göreli yol", () => {
    expect(kaynakBaglantisi("/degerlendirme?ekip=a")).toBe(
      "/degerlendirme?ekip=a",
    );
    expect(kaynakBaglantisi("//kotu.example")).toBeNull();
    expect(kaynakBaglantisi("/\\kotu.example")).toBeNull();
    expect(kaynakBaglantisi("https://kotu.example")).toBeNull();
    expect(kaynakBaglantisi("/\t/kotu.example")).toBeNull();
    expect(kaynakBaglantisi("/\n/kotu.example")).toBeNull();
    expect(kaynakBaglantisi("/a\\b")).toBeNull();
  });
});

describe("hesaplanamayan türler (PO, 14 Aralık)", () => {
  const son = {
    zaman: new Date("2026-12-14T15:00:00Z"),
    hataliTurler: ["talep_yanit_bekliyor"],
  };

  it("son hesaplamada hata veren tür, son başarılı zamanıyla", () => {
    const t = hesaplanamayanTurler(
      TURLER,
      son,
      new Map([["talep_yanit_bekliyor", new Date("2026-12-14T12:05:00Z")]]),
    );
    expect(t).toEqual([
      {
        anahtar: "talep_yanit_bekliyor",
        ad: "Talep yanıt bekliyor",
        sonBasarili: new Date("2026-12-14T12:05:00Z"),
      },
    ]);
    expect(hesaplanamadiMetni(t[0]!)).toBe(
      "hesaplanamadı · son başarılı hesaplama: 14.12.2026 15:05",
    );
  });

  it("hiç başarılı hesaplaması olmayan tür", () => {
    const [t] = hesaplanamayanTurler(TURLER, son, new Map());
    expect(hesaplanamadiMetni(t!)).toBe(
      "hesaplanamadı · son başarılı hesaplama: yok",
    );
  });

  it("hesaplama yoksa ya da hata yoksa boş", () => {
    expect(hesaplanamayanTurler(TURLER, null, new Map())).toEqual([]);
    expect(
      hesaplanamayanTurler(TURLER, { ...son, hataliTurler: [] }, new Map()),
    ).toEqual([]);
  });
});

describe("karar notu (E7-T07)", () => {
  const NOTLU: OkunanUyari = {
    ...OKUNAN,
    id: "9",
    durum: "kapali",
    kapanma: "2026-12-15T10:00:00+00:00",
    kapanmaNedeni: "resolved",
    kararDurumu: "decided",
    kararNotu: {
      metin: "Mentorla görüşüldü.",
      yazanId: "yonetici-1",
      zaman: "2026-12-16T11:05:00.000Z",
    },
  };

  it("kapanan uyarının notu ekrana gelir (AC-08.5)", () => {
    const u = okunandanUyari(NOTLU);
    expect(u?.kararDurumu).toBe("decided");
    expect(u?.kararNotu?.metin).toBe("Mentorla görüşüldü.");
    expect(u?.kararNotu?.zaman.toISOString()).toBe("2026-12-16T11:05:00.000Z");
    expect(okunandanUyari(OKUNAN)?.kararNotu).toBeNull();
  });

  it("notun zamanı bozuksa not gösterilmez, uyarı kalır", () => {
    const u = okunandanUyari({
      ...NOTLU,
      kararNotu: { ...NOTLU.kararNotu!, zaman: "dün" },
    });
    expect(u).not.toBeNull();
    expect(u?.kararNotu).toBeNull();
  });

  it("son düzenleme bilgisi: yazanın adı ve zamanı; ad yoksa yalnız zaman (AC-08.3)", () => {
    const not = okunandanUyari(NOTLU)!.kararNotu!;
    expect(kararNotuBilgisi(not, new Map([["yonetici-1", "Selin Kaya"]]))).toBe(
      "Son düzenleme: Selin Kaya · 16.12.2026 14:05",
    );
    expect(kararNotuBilgisi(not, new Map())).toBe(
      "Son düzenleme: 16.12.2026 14:05",
    );
  });

  it("notu yazanların kimlikleri tekil", () => {
    const sonuc = {
      durum: "tamam" as const,
      acik: [OKUNAN, { ...NOTLU, id: "10", durum: "acik" as const }],
      gecmis: [NOTLU],
      turler: [],
      sonHesaplama: null,
      sonBasarili: {},
    };
    expect(notYazanKimlikleri(sonuc)).toEqual(["yonetici-1"]);
    expect(
      uyariVerisiOlustur(
        sonuc,
        new Map(),
        new Map(),
        new Map([["yonetici-1", "Selin Kaya"]]),
      ).notYazanAdlari.get("yonetici-1"),
    ).toBe("Selin Kaya");
  });
});
