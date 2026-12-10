import { describe, expect, it } from "vitest";

import type { Etkinlik, EtkinlikKaydi, KayitDurumu } from "@/lib/devam";
import { ortakFiltreyiOku } from "@/lib/ortak-filtre";

import {
  ekipSecenekleri,
  katilimciListesi,
  type ListeGirdisi,
  type ListeKatilimcisi,
} from "./liste";

// Test verisi: 5 etkinlik (1–5 Aralık, günde bir), bugün 4 Aralık. 5 Aralık
// henüz gelmedi, sayılmaz. 3 Aralık'taki etkinlikte kaynağın başarılı senkronu
// yok.
const GUNLER = [
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
  "2026-12-05",
];
const ETKINLIKLER: Etkinlik[] = GUNLER.map((gun) => ({
  id: gun,
  gun,
  senkronBasarili: gun !== "2026-12-03",
}));

const kisi = (
  id: string,
  ad: string,
  ekip: string | null,
  aktif = true,
  baslangic = "2026-12-01",
): ListeKatilimcisi => ({ id, ad, rol: "Üye", ekip, baslangic, aktif });

/** Etkinlik id'si günle aynı. */
const kayit = (
  katilimciId: string | null,
  gun: string,
  durum: KayitDurumu = "attended",
): EtkinlikKaydi => ({ katilimciId, etkinlikId: gun, durum });

function girdi(
  katilimcilar: ListeKatilimcisi[],
  kayitlar: EtkinlikKaydi[],
): ListeGirdisi {
  return {
    katilimcilar,
    programGunleri: GUNLER,
    etkinlikler: ETKINLIKLER,
    kayitlar,
    bugun: "2026-12-04",
    sprintler: [],
  };
}

describe("katılımcı devam listesi (T-21.1)", () => {
  it("üç sütun dolu; Katıldığı + Devamsız = sayılan etkinlik", () => {
    // a: 1 ve 2 Aralık katıldı, 3 Aralık kaydı yok ve senkron yok (Kayıt eksik),
    // 4 Aralık kaydı yok ama senkron var (Devamsız).
    const [satir] = katilimciListesi(
      girdi(
        [kisi("a", "Ayşe Kaya", "Ekip 1")],
        [kayit("a", "2026-12-01"), kayit("a", "2026-12-02")],
      ),
      [],
    );
    expect(satir).toMatchObject({
      ad: "Ayşe Kaya",
      rol: "Üye",
      ekip: "Ekip 1",
      katildigiEtkinlik: 2,
      devamsizEtkinlik: 1,
      kayitEksikEtkinlik: 1,
      sayilanEtkinlik: 3,
      oranMetni: "%66,7",
    });
    expect(satir.katildigiEtkinlik + satir.devamsizEtkinlik).toBe(
      satir.sayilanEtkinlik,
    );
  });

  it("Katılmadı kaydı devamsız sayılıyor; gerçekleşmemiş etkinlik sayılmıyor", () => {
    const [satir] = katilimciListesi(
      girdi(
        [kisi("a", "Ayşe Kaya", "Ekip 1")],
        [
          kayit("a", "2026-12-01", "absent"),
          kayit("a", "2026-12-03"),
          kayit("a", "2026-12-05"), // bugünden sonra
        ],
      ),
      [],
    );
    expect(satir).toMatchObject({
      katildigiEtkinlik: 1,
      devamsizEtkinlik: 3,
      kayitEksikEtkinlik: 0,
      sayilanEtkinlik: 4,
    });
  });

  it("sayılan etkinlik yoksa oran '—' gösteriliyor", () => {
    const veri = girdi([kisi("a", "Ayşe Kaya", "Ekip 1")], []);
    const [satir] = katilimciListesi(
      {
        ...veri,
        etkinlikler: ETKINLIKLER.map((e) => ({ ...e, senkronBasarili: false })),
      },
      [],
    );
    expect(satir.sayilanEtkinlik).toBe(0);
    expect(satir.oran).toBeNull();
    expect(satir.oranMetni).toBe("—");
  });

  it("Online Katıldığı etkinliğe, Mazeretli Devamsız etkinliğe sayılıyor", () => {
    const [satir] = katilimciListesi(
      girdi(
        [kisi("a", "Ayşe Kaya", "Ekip 1")],
        [
          kayit("a", "2026-12-01", "online"),
          kayit("a", "2026-12-02", "excused"),
          kayit("a", "2026-12-04", "attended"),
        ],
      ),
      [],
    );
    expect(satir).toMatchObject({
      katildigiEtkinlik: 2,
      devamsizEtkinlik: 1,
      kayitEksikEtkinlik: 1,
      sayilanEtkinlik: 3,
      oranMetni: "%66,7",
    });
  });

  it("programa sonradan başlayan katılımcının önceki etkinlikleri sayılmıyor", () => {
    const [satir] = katilimciListesi(
      girdi(
        [kisi("a", "Ayşe Kaya", "Ekip 1", true, "2026-12-04")],
        [kayit("a", "2026-12-04")],
      ),
      [],
    );
    expect(satir).toMatchObject({
      katildigiEtkinlik: 1,
      devamsizEtkinlik: 0,
      kayitEksikEtkinlik: 0,
      sayilanEtkinlik: 1,
      oranMetni: "%100,0",
    });
  });

  it("seçili ekiplere daralıyor; seçim yoksa tüm program", () => {
    const veri = girdi(
      [
        kisi("a", "Ayşe Kaya", "Ekip 1"),
        kisi("b", "Burak Demir", "Ekip 2"),
        kisi("c", "Cem Yılmaz", "Ekip 1"),
        kisi("d", "Deniz Tan", "Ekip 3"),
        kisi("e", "Ece Su", null),
      ],
      [],
    );
    const idler = (ekipler: string[]) =>
      katilimciListesi(veri, ekipler).map((s) => s.id);
    expect(idler(["Ekip 1"])).toEqual(["a", "c"]);
    expect(idler(["Ekip 1", "Ekip 3"])).toEqual(["a", "c", "d"]);
    expect(idler([])).toEqual(["a", "c", "b", "d", "e"]);
  });

  it("pasif katılımcı ve eşleşmemiş kayıt listede yok", () => {
    const satirlar = katilimciListesi(
      girdi(
        [
          kisi("a", "Ayşe Kaya", "Ekip 1"),
          kisi("p", "Pasif Kişi", "Ekip 1", false),
        ],
        [kayit(null, "2026-12-01"), kayit("a", "2026-12-01")],
      ),
      [],
    );
    expect(satirlar.map((s) => s.id)).toEqual(["a"]);
    expect(satirlar[0].katildigiEtkinlik).toBe(1);
  });

  it("ekibe, sonra Türkçe alfabeye göre sıralanıyor; ekibi olmayan sonda", () => {
    const satirlar = katilimciListesi(
      girdi(
        [
          kisi("1", "Çağla Er", "Ekip 1"),
          kisi("2", "Cem Ak", "Ekip 1"),
          kisi("3", "Zeynep Su", null),
          kisi("4", "İpek Ay", "Ekip 1"),
          kisi("5", "Deniz Tan", "Ekip 0"),
        ],
        [],
      ),
      [],
    );
    expect(satirlar.map((s) => s.ad)).toEqual([
      "Deniz Tan",
      "Cem Ak",
      "Çağla Er",
      "İpek Ay",
      "Zeynep Su",
    ]);
  });
});

describe("haftalık değişim (T-31.1)", () => {
  // Bugün Çarşamba 9 Aralık. Son biten hafta 30 Kasım – 6 Aralık, önceki
  // hafta 23–29 Kasım. Her haftada iki etkinlik; 7 Aralık (devam eden hafta)
  // değişime girmez.
  const HAFTA_GUNLERI = [
    "2026-11-24",
    "2026-11-26",
    "2026-12-01",
    "2026-12-03",
    "2026-12-07",
  ];
  const HAFTA_ETKINLIKLERI: Etkinlik[] = HAFTA_GUNLERI.map((gun) => ({
    id: gun,
    gun,
    senkronBasarili: true,
  }));
  const haftaGirdisi = (
    katilimcilar: ListeKatilimcisi[],
    kayitlar: EtkinlikKaydi[],
  ): ListeGirdisi => ({
    katilimcilar,
    programGunleri: HAFTA_GUNLERI,
    etkinlikler: HAFTA_ETKINLIKLERI,
    kayitlar,
    bugun: "2026-12-09",
    sprintler: [],
  });
  const baslangic = "2026-11-23";

  it("üç durum metinden okunuyor: düşüş, artış, değişmedi", () => {
    const satirlar = katilimciListesi(
      haftaGirdisi(
        [
          kisi("a", "Ali", "E1", true, baslangic),
          kisi("b", "Banu", "E1", true, baslangic),
          kisi("c", "Can", "E1", true, baslangic),
        ],
        [
          // a: önceki 2/2, son biten 1/2 → −50 puan, düşüş.
          kayit("a", "2026-11-24"),
          kayit("a", "2026-11-26"),
          kayit("a", "2026-12-01"),
          // b: önceki 0/2, son biten 2/2 → +100 puan, artış.
          kayit("b", "2026-12-01"),
          kayit("b", "2026-12-03"),
          // c: iki hafta da 1/2 → değişmedi. 7 Aralık'taki kaydı girmez.
          kayit("c", "2026-11-24"),
          kayit("c", "2026-12-03"),
          kayit("c", "2026-12-07"),
        ],
      ),
      [],
    );
    const metin = Object.fromEntries(
      satirlar.map((s) => [s.id, [s.degisimIkonu, s.degisimMetni]]),
    );
    expect(metin).toEqual({
      a: ["▼", "−50 puan, düşüş"],
      b: ["▲", "+100 puan, artış"],
      c: ["■", "0 puan, değişmedi"],
    });
  });

  it("önceki haftada oranı olmayan (sonradan başlayan) katılımcıda '—'", () => {
    const [s] = katilimciListesi(
      haftaGirdisi(
        [kisi("a", "Ali", "E1", true, "2026-11-30")],
        [kayit("a", "2026-12-01")],
      ),
      [],
    );
    expect(s).toMatchObject({
      degisim: null,
      degisimMetni: "—",
      degisimIkonu: null,
    });
  });

  it("seçili tarih aralığından bağımsız: haftalık etkinlikler ayrı verilir", () => {
    const girdiAralikli = {
      ...haftaGirdisi(
        [kisi("a", "Ali", "E1", true, baslangic)],
        [kayit("a", "2026-11-24"), kayit("a", "2026-11-26")],
      ),
      // Seçili aralık yalnızca 7 Aralık: liste oranı o günden.
      etkinlikler: HAFTA_ETKINLIKLERI.filter((e) => e.gun === "2026-12-07"),
    };
    const [s] = katilimciListesi(girdiAralikli, [], HAFTA_ETKINLIKLERI);
    // Önceki 2/2, son biten 0/2 → −100 puan.
    expect(s?.degisimMetni).toBe("−100 puan, düşüş");
  });
});

describe("ekip seçici", () => {
  const katilimcilar = [
    kisi("a", "Ayşe Kaya", "Ekip 2"),
    kisi("b", "Burak Demir", "Ekip 1"),
    kisi("c", "Cem Yılmaz", "Ekip 2"),
    kisi("d", "Deniz Tan", null),
    kisi("p", "Pasif Kişi", "Ekip 9", false),
  ];

  it("aktif katılımcıların ekipleri tekrarsız ve sıralı", () => {
    expect(ekipSecenekleri(katilimcilar)).toEqual(["Ekip 1", "Ekip 2"]);
  });

  it("pasif katılımcısı olan ekip seçilemiyor; adresteki çoklu ekip okunuyor", () => {
    const ekipler = ekipSecenekleri(katilimcilar);
    expect(ortakFiltreyiOku({ ekip: "Ekip 9" }, { ekipler }).ekipler).toEqual(
      [],
    );
    expect(
      ortakFiltreyiOku({ ekip: ["Ekip 2", "Ekip 9"] }, { ekipler }).ekipler,
    ).toEqual(["Ekip 2"]);
  });
});

describe("kritik devamsızlık etiketi ve mentor (T-27.1)", () => {
  // Bugün 4 Aralık: 1, 2 ve 4 Aralık sayılır (3 Aralık senkronsuz, 5 Aralık
  // gelmedi). Ekip 1'in kimliği "1".
  const ekipli = (id: string, ad: string): ListeKatilimcisi => ({
    ...kisi(id, ad, "Ekip 1"),
    ekipId: "1",
  });

  it("dönem oranı eşiğin altındaysa Kritik Devamsızlık, durum Kritik", () => {
    // 1/3 katıldı → %33,3 < 80.
    const [satir] = katilimciListesi(
      {
        ...girdi([ekipli("a", "Ayşe Kaya")], [kayit("a", "2026-12-01")]),
        esik: 80,
      },
      [],
    );
    expect(satir).toMatchObject({
      durum: "kritik",
      etiketler: ["kritik_devamsizlik", "kayit_eksik"],
    });
  });

  it("eşiğin üstünde etiket yok; eşitse Sınırda", () => {
    const hepsi = [
      kayit("a", "2026-12-01"),
      kayit("a", "2026-12-02"),
      kayit("a", "2026-12-03"),
      kayit("a", "2026-12-04"),
    ];
    const [ust] = katilimciListesi(
      { ...girdi([ekipli("a", "Ayşe Kaya")], hepsi), esik: 80 },
      [],
    );
    expect(ust).toMatchObject({ durum: "normal", etiketler: [] });

    const [sinirda] = katilimciListesi(
      { ...girdi([ekipli("a", "Ayşe Kaya")], hepsi), esik: 100 },
      [],
    );
    expect(sinirda).toMatchObject({ durum: "sinirda", etiketler: [] });
  });

  it("kayıt eksik etkinlik tek başına Kritik yapmıyor, Kayıt eksik görünüyor", () => {
    // 1, 2, 4 Aralık katıldı (%100); 3 Aralık kaydı ve senkronu yok.
    const [satir] = katilimciListesi(
      {
        ...girdi(
          [ekipli("a", "Ayşe Kaya")],
          [
            kayit("a", "2026-12-01"),
            kayit("a", "2026-12-02"),
            kayit("a", "2026-12-04"),
          ],
        ),
        esik: 80,
      },
      [],
    );
    expect(satir).toMatchObject({
      durum: "normal",
      etiketler: ["kayit_eksik"],
    });
  });

  it("programa sonradan başlayan önceki etkinlikler yüzünden Kritik olmuyor", () => {
    const [satir] = katilimciListesi(
      {
        ...girdi(
          [
            {
              ...kisi("g", "Gizem Ay", "Ekip 1", true, "2026-12-04"),
              ekipId: "1",
            },
          ],
          [kayit("g", "2026-12-04")],
        ),
        esik: 80,
      },
      [],
    );
    expect(satir).toMatchObject({ durum: "normal", etiketler: [] });
  });

  it("Kritik etiketi seçili tarih aralığına değil dönem oranına bakar", () => {
    // Aralıkta yalnızca 1 Aralık var ve katıldı (%100), ama dönem oranı %33,3.
    const tam = {
      ...girdi([ekipli("a", "Ayşe Kaya")], [kayit("a", "2026-12-01")]),
      esik: 80,
    };
    const [satir] = katilimciListesi(
      {
        ...tam,
        etkinlikler: ETKINLIKLER.filter((e) => e.gun === "2026-12-01"),
      },
      [],
      ETKINLIKLER,
    );
    expect(satir.oranMetni).toBe("%100,0");
    expect(satir).toMatchObject({
      durum: "kritik",
      etiketler: ["kritik_devamsizlik", "kayit_eksik"],
    });
  });

  it("mentor sütunu ekipte bugün mentor olanlardan; ekibi yoksa boş", () => {
    const mentorlar = [
      { ekipId: "1", ad: "Mert Ak", baslangic: "2026-11-01", bitis: null },
      {
        ekipId: "1",
        ad: "Ali Er",
        baslangic: "2026-11-01",
        bitis: "2026-11-30",
      },
      { ekipId: "2", ad: "Can Su", baslangic: "2026-11-01", bitis: null },
    ];
    const satirlar = katilimciListesi(
      {
        ...girdi([ekipli("a", "Ayşe Kaya"), kisi("z", "Zeynep Ok", null)], []),
        mentorlar,
      },
      [],
    );
    expect(satirlar.find((s) => s.id === "a")?.mentorlar).toEqual(["Mert Ak"]);
    expect(satirlar.find((s) => s.id === "z")?.mentorlar).toEqual([]);
  });

  it("eşik verilmezse varsayılan eşik (%80) kullanılır", () => {
    const [satir] = katilimciListesi(
      girdi([ekipli("a", "Ayşe Kaya")], [kayit("a", "2026-12-01")]),
      [],
    );
    expect(satir.durum).toBe("kritik");
  });
});
