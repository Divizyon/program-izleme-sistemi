import { describe, expect, it } from "vitest";

import {
  bireyselDevam,
  ekipDevami,
  formatOran,
  gerceklesmisGunler,
  gunDurumu,
  haftaAraligi,
  istanbulGunu,
  type DevamGirdisi,
  katildiSayilir,
  type DevamKaydi,
  type KayitDurumu,
} from "./devam";

// 1–12 Aralık 2025 arasında hafta içi 10 program günü (sentetik veri).
const GUNLER = [
  "2025-12-01",
  "2025-12-02",
  "2025-12-03",
  "2025-12-04",
  "2025-12-05",
  "2025-12-08",
  "2025-12-09",
  "2025-12-10",
  "2025-12-11",
  "2025-12-12",
];
const BUGUN = "2025-12-12";
const HEPSI_SENKRONLU = new Set(GUNLER);

function kayitlar(
  katilimciId: string | null,
  durumlar: Record<string, KayitDurumu>,
): DevamKaydi[] {
  return Object.entries(durumlar).map(([gun, durum]) => ({
    katilimciId,
    gun,
    durum,
  }));
}

function katildigiGunler(katilimciId: string, adet: number): DevamKaydi[] {
  return GUNLER.slice(0, adet).map((gun) => ({
    katilimciId,
    gun,
    durum: "attended" as const,
  }));
}

describe("gunDurumu", () => {
  it("kayıt varsa kaydın durumunu verir", () => {
    expect(gunDurumu("attended", false)).toBe("attended");
    expect(gunDurumu("absent", true)).toBe("absent");
    expect(gunDurumu("excused", true)).toBe("excused");
    expect(gunDurumu("online", false)).toBe("online");
  });

  it("kayıt yoksa ve senkron başarılıysa Katılmadı sayar", () => {
    expect(gunDurumu(undefined, true)).toBe("absent");
  });

  it("kayıt yoksa ve senkron yoksa Kayıt eksik sayar", () => {
    expect(gunDurumu(undefined, false)).toBe("kayit_eksik");
  });
});

describe("katildiSayilir", () => {
  it("Katıldı ve Online katıldı sayılır", () => {
    expect(katildiSayilir("attended")).toBe(true);
    expect(katildiSayilir("online")).toBe(true);
  });

  it("Katılmadı, Mazeretli ve Kayıt eksik katıldı sayılmaz", () => {
    expect(katildiSayilir("absent")).toBe(false);
    expect(katildiSayilir("excused")).toBe(false);
    expect(katildiSayilir("kayit_eksik")).toBe(false);
  });
});

describe("bireyselDevam", () => {
  it("Mazeretli gün katılmadı sayılır: paydaya girer, paya girmez", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: GUNLER,
      basariliSenkronGunleri: HEPSI_SENKRONLU,
      kayitlar: [
        ...katildigiGunler("ayse", 9),
        ...kayitlar("ayse", { [GUNLER[9]]: "excused" }),
      ],
      bugun: BUGUN,
    });

    expect(sonuc).toMatchObject({
      katildi: 9,
      katilmadi: 1,
      mazeretli: 1,
      online: 0,
      payda: 10,
      oran: 90,
    });
  });

  it("Online gün katıldı sayılır: paya ve paydaya girer", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: GUNLER,
      basariliSenkronGunleri: HEPSI_SENKRONLU,
      kayitlar: GUNLER.map((gun) => ({
        katilimciId: "ayse",
        gun,
        durum: "online" as const,
      })),
      bugun: BUGUN,
    });

    expect(sonuc).toMatchObject({
      katildi: 10,
      online: 10,
      katilmadi: 0,
      payda: 10,
      oran: 100,
    });
  });

  it("karışık: 5 Katıldı, 2 Online, 1 Katılmadı, 1 Mazeretli, 1 Kayıt eksik → %77,8 (7/9)", () => {
    // 9. gün kaynağın senkronu yok ve kayıt da yok → Kayıt eksik.
    const girdi: DevamGirdisi = {
      programGunleri: GUNLER,
      basariliSenkronGunleri: new Set(GUNLER.filter((g) => g !== GUNLER[8])),
      kayitlar: [
        ...katildigiGunler("ayse", 5),
        ...kayitlar("ayse", {
          [GUNLER[5]]: "online",
          [GUNLER[6]]: "online",
          [GUNLER[7]]: "absent",
          [GUNLER[9]]: "excused",
        }),
      ],
      bugun: BUGUN,
    };

    const sonuc = bireyselDevam("ayse", girdi);

    expect(sonuc).toMatchObject({
      katildi: 7,
      online: 2,
      katilmadi: 2,
      mazeretli: 1,
      kayitEksik: 1,
      payda: 9,
    });
    expect(formatOran(sonuc.oran)).toBe("%77,8");
  });

  it("aynı gün Mazeretli ve Online kaydı varsa gün katıldı sayılır", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: [GUNLER[0]],
      basariliSenkronGunleri: HEPSI_SENKRONLU,
      kayitlar: kayitlar("ayse", { [GUNLER[0]]: "excused" }).concat(
        kayitlar("ayse", { [GUNLER[0]]: "online" }),
      ),
      bugun: BUGUN,
    });

    expect(sonuc).toMatchObject({ katildi: 1, online: 1, mazeretli: 0 });
  });

  it("7 Katıldı, 2 Katılmadı, 1 Kayıt eksik → %77,8 (7/9)", () => {
    // 8. gün kaynağın senkronu yok ve kayıt da yok → Kayıt eksik.
    // 9. gün kayıt yok ama senkron var → Katılmadı.
    const girdi: DevamGirdisi = {
      programGunleri: GUNLER,
      basariliSenkronGunleri: new Set(GUNLER.filter((g) => g !== GUNLER[7])),
      kayitlar: [
        ...katildigiGunler("ayse", 7),
        ...kayitlar("ayse", { [GUNLER[9]]: "absent" }),
      ],
      bugun: BUGUN,
    };

    const sonuc = bireyselDevam("ayse", girdi);

    expect(sonuc).toMatchObject({
      katildi: 7,
      katilmadi: 2,
      kayitEksik: 1,
      payda: 9,
    });
    expect(sonuc.oran).toBeCloseTo((7 / 9) * 100);
    expect(formatOran(sonuc.oran)).toBe("%77,8");
  });

  it("program günü yoksa oran null ve '—' gösterilir", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: [],
      basariliSenkronGunleri: new Set(),
      kayitlar: [],
      bugun: BUGUN,
    });

    expect(sonuc.oran).toBeNull();
    expect(formatOran(sonuc.oran)).toBe("—");
  });

  it("bütün günler Kayıt eksik ise oran null", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: GUNLER,
      basariliSenkronGunleri: new Set(),
      kayitlar: [],
      bugun: BUGUN,
    });

    expect(sonuc).toMatchObject({ kayitEksik: 10, payda: 0, oran: null });
  });

  it("henüz gelmemiş program günlerini saymaz", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: GUNLER,
      basariliSenkronGunleri: HEPSI_SENKRONLU,
      kayitlar: katildigiGunler("ayse", 5),
      bugun: "2025-12-05",
    });

    expect(sonuc).toMatchObject({ katildi: 5, payda: 5, oran: 100 });
  });

  it("program günü olmayan güne ait kaydı saymaz", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: GUNLER,
      basariliSenkronGunleri: HEPSI_SENKRONLU,
      kayitlar: [
        ...katildigiGunler("ayse", 10),
        ...kayitlar("ayse", { "2025-12-06": "attended" }), // Cumartesi
      ],
      bugun: BUGUN,
    });

    expect(sonuc).toMatchObject({ katildi: 10, payda: 10, oran: 100 });
  });

  it("aynı gün için tekrar eden kayıt tek gün sayılır, oran %100'ü geçmez", () => {
    const sonuc = bireyselDevam("ayse", {
      programGunleri: GUNLER,
      basariliSenkronGunleri: HEPSI_SENKRONLU,
      kayitlar: [
        ...katildigiGunler("ayse", 10),
        ...katildigiGunler("ayse", 10),
      ],
      bugun: BUGUN,
    });

    expect(sonuc.katildi).toBe(10);
    expect(sonuc.oran).toBe(100);
  });
});

describe("ekipDevami", () => {
  const girdi = (ekKayitlar: DevamKaydi[] = []): DevamGirdisi => ({
    programGunleri: GUNLER,
    basariliSenkronGunleri: HEPSI_SENKRONLU,
    kayitlar: [
      ...katildigiGunler("ali", 10),
      ...katildigiGunler("ayse", 8),
      ...katildigiGunler("can", 6),
      ...ekKayitlar,
    ],
    bugun: BUGUN,
  });

  it("3 aktif üye, 10 gün, toplam 24 Katıldı → %80 (24/30)", () => {
    const sonuc = ekipDevami(
      [
        { id: "ali", aktif: true },
        { id: "ayse", aktif: true },
        { id: "can", aktif: true },
      ],
      girdi(),
    );

    expect(sonuc).toMatchObject({ aktifUyeSayisi: 3, katildi: 24, payda: 30 });
    expect(sonuc.oran).toBe(80);
    expect(formatOran(sonuc.oran)).toBe("%80,0");
  });

  it("oran %100'ü geçmiyor: ekip dışı ve tekrar eden kayıtlar paya eklenmiyor", () => {
    const sonuc = ekipDevami(
      [
        { id: "ali", aktif: true },
        { id: "ayse", aktif: true },
        { id: "can", aktif: true },
      ],
      girdi([...katildigiGunler("ali", 10), ...katildigiGunler("baska", 10)]),
    );

    expect(sonuc.katildi).toBe(24);
    expect(sonuc.oran).toBeLessThanOrEqual(100);
  });

  it("pasif üye ve eşleşmemiş kayıt sayıya girmiyor", () => {
    const sonuc = ekipDevami(
      [
        { id: "ali", aktif: true },
        { id: "ayse", aktif: true },
        { id: "can", aktif: true },
        { id: "deniz", aktif: false },
      ],
      girdi([
        ...katildigiGunler("deniz", 10),
        ...GUNLER.map((gun) => ({
          katilimciId: null,
          gun,
          durum: "attended" as const,
        })),
      ]),
    );

    expect(sonuc).toMatchObject({ aktifUyeSayisi: 3, katildi: 24, payda: 30 });
    expect(sonuc.oran).toBe(80);
  });

  it("aynı üye listede iki kez geçse de bir kez sayılır", () => {
    const sonuc = ekipDevami(
      [
        { id: "ali", aktif: true },
        { id: "ali", aktif: true },
      ],
      girdi(),
    );

    expect(sonuc).toMatchObject({ aktifUyeSayisi: 1, katildi: 10, payda: 10 });
  });

  it("aktif üye ya da program günü yoksa oran null", () => {
    expect(ekipDevami([], girdi()).oran).toBeNull();
    expect(
      ekipDevami([{ id: "ali", aktif: true }], {
        ...girdi(),
        programGunleri: [],
      }).oran,
    ).toBeNull();
  });
});

describe("gerceklesmisGunler", () => {
  it("tekrarları atar, sıralar ve gelecek günleri çıkarır", () => {
    expect(
      gerceklesmisGunler(
        ["2025-12-03", "2025-12-01", "2025-12-03"],
        "2025-12-02",
      ),
    ).toEqual(["2025-12-01"]);
  });

  it("biçimi bozuk günü reddeder", () => {
    expect(() => gerceklesmisGunler(["1.12.2025"], BUGUN)).toThrow(RangeError);
  });
});

describe("formatOran", () => {
  it("bir ondalıkla, Türkçe biçimde gösterir", () => {
    expect(formatOran(100)).toBe("%100,0");
    expect(formatOran(0)).toBe("%0,0");
    expect(formatOran(66.66666)).toBe("%66,7");
  });
});

describe("istanbulGunu", () => {
  it("günü Türkiye saatine göre verir", () => {
    // UTC 21:30 = İstanbul 00:30, ertesi gün
    expect(istanbulGunu(new Date("2025-12-01T21:30:00Z"))).toBe("2025-12-02");
    expect(istanbulGunu(new Date("2025-12-01T20:59:00Z"))).toBe("2025-12-01");
  });
});

describe("haftaAraligi", () => {
  it("haftayı Pazartesi–Pazar verir", () => {
    const hafta = { baslangic: "2025-12-01", bitis: "2025-12-07" };
    expect(haftaAraligi("2025-12-01")).toEqual(hafta); // Pazartesi
    expect(haftaAraligi("2025-12-04")).toEqual(hafta); // Perşembe
    expect(haftaAraligi("2025-12-07")).toEqual(hafta); // Pazar
  });

  it("ay ve yıl sınırını doğru geçer", () => {
    expect(haftaAraligi("2026-01-01")).toEqual({
      baslangic: "2025-12-29",
      bitis: "2026-01-04",
    });
  });
});
