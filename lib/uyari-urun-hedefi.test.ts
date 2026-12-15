import { describe, expect, it } from "vitest";

import {
  programYarisiGectiMi,
  URUN_HEDEFI_BAGLANTISI,
  URUN_HEDEFI_GERISINDE,
  urunHedefiDurumlari,
  urunHedefiKurali,
  type UrunHedefiGirdisi,
} from "./uyari-urun-hedefi";

// Program dönemi 19 Kasım – 18 Aralık 2026: 30 gün. Yarısı 15 gün; 16.
// gün (4 Aralık) yarıyı geçmiş sayılır.
const DONEM = { baslangic: "2026-11-19", bitis: "2026-12-18" };

function girdi(ek: Partial<UrunHedefiGirdisi> = {}): UrunHedefiGirdisi {
  return {
    programAnahtari: 1,
    donem: DONEM,
    bugun: "2026-12-10",
    hedef: 10,
    gerceklesen: 3,
    esikYuzde: 50,
    ...ek,
  };
}

describe("programYarisiGectiMi", () => {
  it("yarı tam dolunca geçmiş sayılmaz; ertesi gün sayılır", () => {
    expect(programYarisiGectiMi(DONEM, "2026-12-03")).toBe(false); // 15. gün
    expect(programYarisiGectiMi(DONEM, "2026-12-04")).toBe(true); // 16. gün
  });

  it("dönem dışında false", () => {
    expect(programYarisiGectiMi(DONEM, "2026-11-18")).toBe(false);
    expect(programYarisiGectiMi(DONEM, "2026-12-19")).toBe(false); // showcase günü
  });
});

describe("urunHedefiDurumlari · E6-T12", () => {
  it("programın yarısı geçmiş ve gerçekleşen eşiğin altında: uyarı açılır (konu program)", () => {
    expect(urunHedefiDurumlari(girdi())).toEqual([
      {
        tur: URUN_HEDEFI_GERISINDE,
        konu: { tur: "program", id: "1" },
        ekipRef: null,
        aciklama: "Gerçekleşen 3 ürün, hedef 10 (%30); eşik %50.",
        deger: 30,
        esik: 50,
        baglanti: URUN_HEDEFI_BAGLANTISI,
      },
    ]);
  });

  it("Programın ilk yarısında hedef uyarısı açılmıyor", () => {
    expect(
      urunHedefiDurumlari(girdi({ bugun: "2026-11-25", gerceklesen: 0 })),
    ).toEqual([]);
  });

  it("gerçekleşen eşiğe eşit ya da üstündeyse uyarı yok", () => {
    expect(urunHedefiDurumlari(girdi({ gerceklesen: 5 }))).toEqual([]);
    expect(urunHedefiDurumlari(girdi({ gerceklesen: 12 }))).toEqual([]);
  });

  it("hedef girilmemişse karşılaştırma yapılmaz", () => {
    expect(urunHedefiDurumlari(girdi({ hedef: null }))).toEqual([]);
  });

  it("eşik ayardan gelir; oran bir ondalıkla", () => {
    const [d] = urunHedefiDurumlari(
      girdi({ hedef: 3, gerceklesen: 2, esikYuzde: 75 }),
    );
    expect(d.deger).toBe(66.7);
    expect(d.esik).toBe(75);
    expect(d.aciklama).toBe("Gerçekleşen 2 ürün, hedef 3 (%66,7); eşik %75.");
  });
});

describe("urunHedefiKurali", () => {
  const { esikYuzde: _, ...okunan } = girdi();

  it("eşik tabloda yoksa varsayılan %50", async () => {
    const kural = urunHedefiKurali({
      oku: async () => ({ ...okunan, gerceklesen: 4 }),
      esik: async () => null,
    });
    expect(kural.tur).toBe("urun_hedefi_gerisinde");
    await expect(kural.hesapla()).resolves.toMatchObject([
      { deger: 40, esik: 50 },
    ]);
  });

  it("tablodaki eşik kullanılır", async () => {
    const kural = urunHedefiKurali({
      oku: async () => ({ ...okunan, gerceklesen: 4 }),
      esik: async () => 30,
    });
    await expect(kural.hesapla()).resolves.toEqual([]);
  });

  it("program yoksa (oku null) uyarı yok", async () => {
    const kural = urunHedefiKurali({
      oku: async () => null,
      esik: async () => 50,
    });
    await expect(kural.hesapla()).resolves.toEqual([]);
  });

  it("veri okunamazsa hata verir; Epic 7 türü hesaplanmadı sayar", async () => {
    const kural = urunHedefiKurali({
      oku: async () => {
        throw new Error("okunamadı");
      },
      esik: async () => 50,
    });
    await expect(kural.hesapla()).rejects.toThrow("okunamadı");
  });
});
