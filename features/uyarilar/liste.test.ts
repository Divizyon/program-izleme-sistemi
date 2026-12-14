import { describe, expect, it } from "vitest";

import {
  acikUyarilar,
  degerEsikMetni,
  ekipSecenekleri,
  gecmisUyarilar,
  hesaplamaOlustur,
  hesaplanamadiMetni,
  hesaplanamayanTurler,
  kaynakBaglantisi,
  suz,
  suzmeCoz,
  turAdi,
  turOlustur,
  uyariOlustur,
  type Suzme,
  type Uyari,
  type UyariTuru,
} from "./liste";

const HAM = {
  id: 7,
  alert_type: "talep_yanit_bekliyor",
  subject_type: "team",
  subject_id: "ekip-a",
  squad_ref: "Ekip A",
  description: "10 günü aşan 2 talep yanıt bekliyor",
  value: "2",
  threshold: 10,
  source_path: "/program?ekip=ekip-a",
  opened_at: "2026-12-14T09:00:00+00:00",
  last_seen_at: "2026-12-14T15:00:00+00:00",
  closed_at: null,
  close_reason: null,
  decision_status: "pending",
};

function uyari(ozellik: Partial<Uyari>): Uyari {
  return {
    id: 1,
    tur: "talep_yanit_bekliyor",
    konuTuru: "team",
    konuId: "ekip-a",
    ekip: "Ekip A",
    aciklama: "açıklama",
    deger: 2,
    esik: 10,
    kaynak: "/program",
    acilma: new Date("2026-12-14T09:00:00Z"),
    sonGorulme: new Date("2026-12-14T15:00:00Z"),
    kapanma: null,
    kapanmaNedeni: null,
    kararDurumu: "pending",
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

describe("uyariOlustur", () => {
  it("kayıt satırını ekran biçimine çevirir; numeric metin de sayı olur", () => {
    const u = uyariOlustur(HAM);
    expect(u).toMatchObject({
      id: 7,
      tur: "talep_yanit_bekliyor",
      konuTuru: "team",
      ekip: "Ekip A",
      deger: 2,
      esik: 10,
      kapanma: null,
      kararDurumu: "pending",
    });
    expect(u?.acilma.toISOString()).toBe("2026-12-14T09:00:00.000Z");
  });

  it("biçimi tutmayan satır gösterilmez", () => {
    expect(uyariOlustur({ ...HAM, subject_type: "program" })).toBeNull();
    expect(uyariOlustur({ ...HAM, opened_at: "dün" })).toBeNull();
    expect(uyariOlustur({ ...HAM, value: "çok" })).toBeNull();
    expect(uyariOlustur(null)).toBeNull();
  });

  it("boş ekip yok sayılır", () => {
    expect(uyariOlustur({ ...HAM, squad_ref: "  " })?.ekip).toBeNull();
  });

  it("kapanan uyarının zamanı ve nedeni okunur", () => {
    const u = uyariOlustur({
      ...HAM,
      closed_at: "2026-12-14T16:00:00+00:00",
      close_reason: "type_disabled",
    });
    expect(u?.kapanma?.toISOString()).toBe("2026-12-14T16:00:00.000Z");
    expect(u?.kapanmaNedeni).toBe("type_disabled");
  });
});

describe("tür ve hesaplama satırları", () => {
  it("tür ayarı", () => {
    expect(turOlustur({ key: "a", name: "A türü", is_enabled: true })).toEqual({
      anahtar: "a",
      ad: "A türü",
      acik: true,
    });
    expect(turOlustur({ key: "a" })).toBeNull();
  });

  it("son hesaplama", () => {
    const h = hesaplamaOlustur({
      ran_at: "2026-12-14T15:00:00+00:00",
      failed_types: ["a"],
    });
    expect(h?.zaman.toISOString()).toBe("2026-12-14T15:00:00.000Z");
    expect(h?.hataliTurler).toEqual(["a"]);
  });
});

describe("suzmeCoz", () => {
  it("dört alanı adresten okur", () => {
    expect(
      suzmeCoz({
        tur: "talep_yanit_bekliyor",
        ekip: ["Ekip A", "Ekip B"],
        konu: "participant",
        karar: "decided",
      }),
    ).toEqual({
      tur: "talep_yanit_bekliyor",
      ekip: "Ekip A",
      konu: "participant",
      karar: "decided",
    });
  });

  it("boş ve bilinmeyen değerler süzmez", () => {
    expect(suzmeCoz({ tur: " ", konu: "program", karar: "toString" })).toEqual({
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
    uyari({ id: 2, tur: "donemlik_ilerleme_yok", konuTuru: "participant" }),
    uyari({ id: 3, ekip: "Ekip B", kararDurumu: "decided" }),
    uyari({ id: 4, konuTuru: "event", ekip: null }),
  ];
  const hepsi: Suzme = { tur: null, ekip: null, konu: null, karar: null };

  it("süzme yoksa hepsi", () => {
    expect(suz(liste, hepsi).map((u) => u.id)).toEqual([1, 2, 3, 4]);
  });

  it("türe, ekibe, konu türüne ve karar durumuna göre", () => {
    const ids = (s: Partial<Suzme>) =>
      suz(liste, { ...hepsi, ...s }).map((u) => u.id);
    expect(ids({ tur: "donemlik_ilerleme_yok" })).toEqual([2]);
    expect(ids({ ekip: "Ekip B" })).toEqual([3]);
    expect(ids({ konu: "event" })).toEqual([4]);
    expect(ids({ karar: "decided" })).toEqual([3]);
    expect(ids({ ekip: "Ekip A", konu: "team" })).toEqual([1]);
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
  it("ekip seçenekleri tekil ve Türkçe alfabetik", () => {
    expect(
      ekipSecenekleri([
        uyari({ ekip: "Çınar" }),
        uyari({ ekip: "Zeytin" }),
        uyari({ ekip: "Çınar" }),
        uyari({ ekip: "Defne" }),
        uyari({ ekip: null }),
      ]),
    ).toEqual(["Çınar", "Defne", "Zeytin"]);
  });

  it("tür adı ayarlardan; bilinmeyen tür anahtarıyla", () => {
    expect(turAdi(TURLER, "talep_yanit_bekliyor")).toBe("Talep yanıt bekliyor");
    expect(turAdi(TURLER, "yeni_tur")).toBe("yeni_tur");
  });

  it("değer / eşik", () => {
    expect(degerEsikMetni({ deger: 2, esik: 10 })).toBe("2 / 10");
    expect(degerEsikMetni({ deger: 37.5, esik: null })).toBe("37,5 / —");
  });

  it("kaynak bağlantısı yalnızca uygulama içi göreli yol", () => {
    expect(kaynakBaglantisi("/degerlendirme?ekip=a")).toBe(
      "/degerlendirme?ekip=a",
    );
    expect(kaynakBaglantisi("//kotu.example")).toBeNull();
    expect(kaynakBaglantisi("/\\kotu.example")).toBeNull();
    expect(kaynakBaglantisi("https://kotu.example")).toBeNull();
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
