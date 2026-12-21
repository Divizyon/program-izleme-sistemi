import { describe, expect, it } from "vitest";

import type { Etkinlik, EtkinlikKaydi, KayitDurumu } from "@/lib/devam";

import {
  agacModeli,
  ekipSecenekleri,
  esigiOku,
  guncelSprint,
  kisiDurumu,
  kisiKodu,
  trendModeli,
} from "./agac";
import type { ListeGirdisi, ListeKatilimcisi } from "./liste";

// 18 Aralık 2026 Cuma. Hafta 1: 30 Kas–6 Ara, Hafta 2: 7–13, Hafta 3: 14–20.
const BUGUN = "2026-12-18";

const kisi = (
  id: string,
  ad: string,
  ekip: string | null,
  ek: Partial<ListeKatilimcisi> = {},
): ListeKatilimcisi => ({
  id,
  ad,
  rol: "Üye",
  ekip,
  ekipId: ekip,
  baslangic: "2026-12-01",
  aktif: true,
  ...ek,
});

const ETKINLIKLER: Etkinlik[] = [
  { id: "e1", gun: "2026-12-02", senkronBasarili: true }, // hafta 1
  { id: "e2", gun: "2026-12-09", senkronBasarili: true }, // hafta 2
  { id: "e3", gun: "2026-12-16", senkronBasarili: true }, // hafta 3
  { id: "e4", gun: "2026-12-17", senkronBasarili: true }, // hafta 3
];

/** Her kişi için etkinlik → durum; yazılmayan etkinlikte kayıt yok (devamsız). */
function kayitlar(
  tablo: Record<string, Partial<Record<string, KayitDurumu>>>,
): EtkinlikKaydi[] {
  return Object.entries(tablo).flatMap(([katilimciId, etkinlikler]) =>
    Object.entries(etkinlikler).map(([etkinlikId, durum]) => ({
      katilimciId,
      etkinlikId,
      durum: durum!,
    })),
  );
}

const GIRDI: ListeGirdisi = {
  katilimcilar: [
    kisi("k1", "Çiğdem Yılmaz", "Kuzey"),
    kisi("k2", "Ayşe Kaya", "Kuzey"),
    kisi("k3", "Burak Er", "Kuzey"),
    kisi("k4", "Cem Ak", "Güney"),
    kisi("k5", "Deniz Pasif", "Güney", { aktif: false }),
    kisi("k6", "Ekibi Yok", null),
    // Programa 16 Aralık'ta başladı: yalnızca e3 ve e4 sayılır, hiç gelmedi.
    kisi("k7", "Yeni Gelen", "Güney", { baslangic: "2026-12-16" }),
  ],
  programGunleri: ["2026-12-01", "2026-12-31"],
  etkinlikler: ETKINLIKLER,
  kayitlar: kayitlar({
    k1: { e1: "attended", e2: "attended", e3: "attended", e4: "attended" },
    k2: { e1: "attended", e2: "attended", e3: "absent", e4: "attended" },
    k3: { e1: "absent", e2: "absent", e3: "attended", e4: "absent" },
    k4: { e1: "attended", e2: "online", e3: "excused", e4: "attended" },
    k5: { e1: "attended" },
  }),
  bugun: BUGUN,
  sprintler: [
    { id: 1, ad: "Sprint 1", baslangic: "2026-12-01", bitis: "2026-12-14" },
    { id: 2, ad: "Sprint 2", baslangic: "2026-12-15", bitis: "2026-12-28" },
    { id: 3, ad: "Sprint 3", baslangic: "2026-12-29", bitis: "2027-01-11" },
  ],
  fotograflar: { k2: "https://ornek.invalid/ayse.jpg" },
};

describe("eşik (ekran içi %50 / %60 / %70, varsayılan %60)", () => {
  it("adresten okunur; geçersiz ya da yoksa %60", () => {
    expect(esigiOku("50")).toBe(50);
    expect(esigiOku("70")).toBe(70);
    expect(esigiOku(["50", "70"])).toBe(50);
    for (const gecersiz of [undefined, "", "55", "80", "abc"])
      expect(esigiOku(gecersiz)).toBe(60);
  });

  it("oran eşiğin altındaysa kritik, eşitse ya da üstündeyse eşiğin üstünde, yoksa veri yok", () => {
    for (const esik of [50, 60, 70] as const) {
      expect(kisiDurumu(esik - 1, esik)).toBe("kritik");
      // Karşılaştırma ekranda görünen yuvarlanmış değerle yapılır (lib/durum.ts):
      // %59,6 ekranda %59,6 görünür ama tam sayıya yuvarlanınca %60 sayılır.
      expect(kisiDurumu(esik - 0.4, esik)).toBe("ustunde");
      expect(kisiDurumu(esik, esik)).toBe("ustunde");
      expect(kisiDurumu(esik + 10, esik)).toBe("ustunde");
      expect(kisiDurumu(null, esik)).toBe("veri_yok");
    }
    // Sınır değer eşiğe göre değişir: %65, %70'te kritik, %60'ta değil.
    expect(kisiDurumu(65, 70)).toBe("kritik");
    expect(kisiDurumu(65, 60)).toBe("ustunde");
    // %0 verisi var, kritik (veri yok değil).
    expect(kisiDurumu(0, 60)).toBe("kritik");
  });
});

describe("kişi kodu", () => {
  it("iki haneli ve 1'den başlar", () => {
    expect(kisiKodu(1)).toBe("S01");
    expect(kisiKodu(9)).toBe("S09");
    expect(kisiKodu(10)).toBe("S10");
  });
});

describe("ekip seçenekleri", () => {
  it("aktif katılımcısı olan ekipler, kişi sayısıyla ve ada göre; ekibi olmayan ve pasif sayılmaz", () => {
    expect(ekipSecenekleri(GIRDI.katilimcilar)).toEqual([
      { ad: "Güney", kisiSayisi: 2 },
      { ad: "Kuzey", kisiSayisi: 3 },
    ]);
  });
});

describe("ağaç: ekip ve kişi gruplama, ortalama", () => {
  const agac = agacModeli(GIRDI, [], GIRDI.etkinlikler, 60);

  it("ekipler ada göre; toplam kişi ve ekip sayısı", () => {
    expect(agac.ekipler.map((e) => e.ad)).toEqual(["Güney", "Kuzey"]);
    expect(agac.ekipSayisi).toBe(2);
    expect(agac.kisiSayisi).toBe(5);
    expect(agac.ekipler.map((e) => e.kisiSayisi)).toEqual([2, 3]);
  });

  it("kişi kodu ekip içinde ada göre (Türkçe alfabe); filtreden bağımsız", () => {
    const kuzey = agac.ekipler.find((e) => e.ad === "Kuzey")!;
    expect(kuzey.kisiler.map((k) => [k.kod, k.ad])).toEqual([
      ["S01", "Ayşe Kaya"],
      ["S02", "Burak Er"],
      ["S03", "Çiğdem Yılmaz"],
    ]);
    // Yalnızca Güney seçili olsa da Güney'in kodları aynı.
    const yalnizGuney = agacModeli(GIRDI, ["Güney"], GIRDI.etkinlikler, 60);
    expect(yalnizGuney.ekipler[0].kisiler.map((k) => k.kod)).toEqual([
      "S01",
      "S02",
    ]);
  });

  it("pasif katılımcı ve ekipsiz katılımcı ağaçta yok", () => {
    const adlar = agac.ekipler.flatMap((e) => e.kisiler.map((k) => k.ad));
    expect(adlar).not.toContain("Deniz Pasif");
    expect(adlar).not.toContain("Ekibi Yok");
  });

  it("kişinin oranı ortak devam kuralından; sayılan etkinlik yoksa veri yok", () => {
    const kuzey = agac.ekipler.find((e) => e.ad === "Kuzey")!;
    const ayse = kuzey.kisiler.find((k) => k.ad === "Ayşe Kaya")!;
    expect(ayse).toMatchObject({ oran: 75, katildi: 3, devamsiz: 1 });
    expect(ayse.durum).toBe("ustunde");
    const burak = kuzey.kisiler.find((k) => k.ad === "Burak Er")!;
    expect(burak).toMatchObject({ oran: 25, durum: "kritik" });
    // Tarih aralığında etkinlik yoksa oranlar yok: veri yok.
    const bos = agacModeli(GIRDI, [], [], 60);
    expect(bos.ekipler.flatMap((e) => e.kisiler.map((k) => k.durum))).toEqual(
      Array(5).fill("veri_yok"),
    );
    expect(bos.ekipler.map((e) => e.ortalama)).toEqual([null, null]);
  });

  it("ekip ortalaması üyelerin oranlarının ortalaması değil, katıldı / payda toplamı", () => {
    // Kuzey: Ayşe 3/4, Burak 1/4, Çiğdem 4/4 → 8/12.
    const kuzey = agac.ekipler.find((e) => e.ad === "Kuzey")!;
    expect(kuzey.ortalama).toBeCloseTo((8 / 12) * 100, 6);
    // Güney: Cem 3/4 (online sayılır, mazeretli devamsız), Yeni Gelen 0/2
    // (programa 16 Aralık'ta başladı, yalnız e3 ve e4 sayılır) → 3/6.
    const guney = agac.ekipler.find((e) => e.ad === "Güney")!;
    expect(guney.ortalama).toBeCloseTo(50, 6);
  });

  it("eşik, kişinin durumunu değiştirir (%50 / %60 / %70)", () => {
    const durum = (esik: number, ad: string) =>
      agacModeli(GIRDI, [], GIRDI.etkinlikler, esik)
        .ekipler.flatMap((e) => e.kisiler)
        .find((k) => k.ad === ad)!.durum;
    // Cem %75; Ayşe %75; Yeni Gelen %0.
    expect(durum(70, "Cem Ak")).toBe("ustunde");
    expect(durum(70, "Ayşe Kaya")).toBe("ustunde");
    expect(durum(50, "Yeni Gelen")).toBe("kritik");
    const orta = agacModeli(GIRDI, [], GIRDI.etkinlikler, 60)
      .ekipler.flatMap((e) => e.kisiler)
      .find((k) => k.ad === "Burak Er")!;
    expect(orta.durum).toBe("kritik");
    // %25 hiçbir eşikte üste çıkmaz; %75 hiçbirinde kritik olmaz.
    for (const esik of [50, 60, 70])
      expect(durum(esik, "Burak Er")).toBe("kritik");
  });

  it("ekip filtresi yalnızca seçili ekipleri bırakır; filtre boşsa hepsi", () => {
    expect(
      agacModeli(GIRDI, ["Kuzey"], GIRDI.etkinlikler, 60).ekipler.map(
        (e) => e.ad,
      ),
    ).toEqual(["Kuzey"]);
    const kuzey = agacModeli(GIRDI, ["Kuzey"], GIRDI.etkinlikler, 60);
    expect(kuzey.kisiSayisi).toBe(3);
    expect(kuzey.ekipSayisi).toBe(1);
  });

  it("tarih aralığı oranları değiştirir (yalnız aralıktaki etkinlikler)", () => {
    // Yalnız hafta 3 (e3, e4): Ayşe 1/2.
    const hafta3 = GIRDI.etkinlikler.filter((e) => e.gun >= "2026-12-14");
    const ayse = agacModeli(GIRDI, [], hafta3, 60)
      .ekipler.flatMap((e) => e.kisiler)
      .find((k) => k.ad === "Ayşe Kaya")!;
    expect(ayse).toMatchObject({ oran: 50, durum: "kritik" });
  });

  it("fotoğraf adresi yalnız fotoğrafı olanda; yoksa null (baş harfler)", () => {
    const kisiler = agac.ekipler.flatMap((e) => e.kisiler);
    expect(kisiler.find((k) => k.ad === "Ayşe Kaya")!.fotografAdresi).toBe(
      "https://ornek.invalid/ayse.jpg",
    );
    expect(kisiler.find((k) => k.ad === "Burak Er")!.fotografAdresi).toBeNull();
  });
});

describe("sprint katılımı (gerçek sprint verisinden)", () => {
  it("bugün başlamış son sprint seçilir; başlamamış sprint sayılmaz", () => {
    expect(guncelSprint(GIRDI.sprintler!, BUGUN)?.ad).toBe("Sprint 2");
    expect(guncelSprint(GIRDI.sprintler!, "2026-11-01")).toBeNull();
    expect(guncelSprint([], BUGUN)).toBeNull();
  });

  it("kişinin sprint oranı sprintin kendi etkinlikleriyle; tarih filtresinden bağımsız", () => {
    // Sprint 2: 15–28 Aralık → e3, e4. Ayşe 1/2; filtre aralığı boş olsa da.
    const agac = agacModeli(GIRDI, [], [], 60);
    const ayse = agac.ekipler
      .flatMap((e) => e.kisiler)
      .find((k) => k.ad === "Ayşe Kaya")!;
    expect(ayse.sprintOrani).toBe(50);
    expect(agac.sprintAdi).toBe("Sprint 2");
  });

  it("sprint verisi yoksa sprint oranı ve adı yok (örnek veri üretilmez)", () => {
    const agac = agacModeli(
      { ...GIRDI, sprintler: undefined },
      [],
      GIRDI.etkinlikler,
      60,
    );
    expect(agac.sprintAdi).toBeNull();
    expect(
      agac.ekipler.flatMap((e) => e.kisiler.map((k) => k.sprintOrani)),
    ).toEqual(Array(5).fill(null));
  });
});

describe("devam trendi", () => {
  const tum = trendModeli(
    GIRDI,
    { ekipler: [], tarih: { tur: "tum-program" } },
    60,
  );

  it("program başından bugünün haftasına her hafta bir nokta; bugünün haftası devam ediyor", () => {
    expect(tum.haftalik.map((h) => [h.no, h.baslangic, h.devamEdiyor])).toEqual(
      [
        [1, "2026-11-30", false],
        [2, "2026-12-07", false],
        [3, "2026-12-14", true],
      ],
    );
    expect(tum.haftalik.map((h) => h.ad)).toEqual([
      "1. hafta",
      "2. hafta",
      "3. hafta",
    ]);
  });

  it("oran ortak devam kuralından; eşiğin altındaki hafta işaretlenir", () => {
    // Hafta 1: e1, katılan 3/4 aktif (Ayşe, Çiğdem, Cem; Burak yok; Yeni Gelen programda değil).
    expect(tum.haftalik[0].oran).toBeCloseTo(75, 6);
    // Eşik %80'in üstünde olmadığı için %75 kritik; %60'ta değil.
    expect(tum.haftalik[0].esikAltinda).toBe(false);
    const yuksek = trendModeli(
      GIRDI,
      { ekipler: [], tarih: { tur: "tum-program" } },
      70,
    );
    expect(yuksek.haftalik[0].esikAltinda).toBe(false);
    expect(yuksek.haftalik[2].esikAltinda).toBe(
      yuksek.haftalik[2].oran !== null && yuksek.haftalik[2].oran < 70,
    );
  });

  it("seçili ekip ve tarih filtresini izler", () => {
    const kuzey = trendModeli(
      GIRDI,
      { ekipler: ["Kuzey"], tarih: { tur: "tum-program" } },
      60,
    );
    // Kuzey hafta 1: Ayşe ve Çiğdem katıldı, Burak devamsız → 2/3.
    expect(kuzey.haftalik[0].oran).toBeCloseTo((2 / 3) * 100, 6);
    // Yalnız 7–13 Aralık: aralığa değen tek hafta.
    const aralik = trendModeli(
      GIRDI,
      {
        ekipler: [],
        tarih: { tur: "aralik", baslangic: "2026-12-07", bitis: "2026-12-13" },
      },
      60,
    );
    expect(aralik.haftalik.map((h) => h.no)).toEqual([2]);
    expect(aralik.sprint.map((s) => s.ad)).toEqual(["Sprint 1"]);
  });

  it("verisiz hafta %0 değil, oran yok", () => {
    const bos = trendModeli(
      { ...GIRDI, etkinlikler: [], kayitlar: [] },
      { ekipler: [], tarih: { tur: "tum-program" } },
      60,
    );
    expect(bos.haftalik.every((h) => h.oran === null)).toBe(true);
    expect(bos.haftalik.some((h) => h.esikAltinda)).toBe(false);
  });

  it("sprint serisi gerçek sprintlerden; başlamamış sprint yok, bugünün sprinti devam ediyor", () => {
    expect(tum.sprint.map((s) => [s.ad, s.devamEdiyor])).toEqual([
      ["Sprint 1", false],
      ["Sprint 2", true],
    ]);
  });
});
