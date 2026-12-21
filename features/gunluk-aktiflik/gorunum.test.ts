import { describe, expect, it } from "vitest";

import { type GorunumGirdisi, gorunumuKur } from "./gorunum";

const uye = (id: string, ekipId: string, giris = "2026-12-01") => ({
  id,
  etkin: true,
  uyelikler: [{ ekipId, giris, cikis: null }],
});

const girdi: GorunumGirdisi = {
  programGunleri: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
  bugun: "2026-12-03",
  ekipler: [
    { id: "2", ad: "Marketplace" },
    { id: "1", ad: "Çırak" },
  ],
  katilimcilar: [uye("a1", "1"), uye("a2", "1"), uye("b1", "2")],
  kisiler: [
    { kullaniciId: "a1", eslesti: true, gunler: ["2026-12-01", "2026-12-02"] },
    { kullaniciId: "b1", eslesti: true, gunler: ["2026-12-01"] },
    { kullaniciId: "x9", eslesti: false, gunler: ["2026-12-02"] },
  ],
};

describe("gorunumuKur", () => {
  it("varsayılan: bütün program günleri, son gerçekleşmiş gün, Türkçe sıralı ekipler", () => {
    const g = gorunumuKur(girdi, {});
    expect(g.gunler.map((x) => x.gun)).toEqual(girdi.programGunleri);
    expect(g.gunler[3].gelecek).toBe(true);
    expect(g.seciliGun).toBe("2026-12-03");
    expect(g.gunSecenekleri).toEqual([
      "2026-12-03",
      "2026-12-02",
      "2026-12-01",
    ]);
    expect(g.ekipAdlari).toEqual(["Çırak", "Marketplace"]);
    expect(g.aralik).toEqual({ baslangic: "2026-12-01", bitis: "2026-12-03" });
  });

  it("program geneli eşleşmeyen kaydı kişi sayısına katar", () => {
    const g = gorunumuKur(girdi, {});
    expect(g.gunler[1]).toMatchObject({ kisiSayisi: 2, payda: 3 });
  });

  it("ekip seçilince günler ve ekip tablosu o ekibe daralır", () => {
    const g = gorunumuKur(girdi, { ekip: "Çırak" });
    expect(g.gunler[1]).toMatchObject({ kisiSayisi: 1, payda: 2, oran: 50 });
    expect(g.ekipSatirlari.map((e) => e.ad)).toEqual(["Çırak"]);
    // Tek ekip seçiliyse grafikte o ekip karşılaştırılır.
    expect(g.grafik.map((s) => s.ad)).toEqual(["Program geneli", "Çırak"]);
  });

  it("seçilen günün ekip sayıları ve aralık ortalaması", () => {
    const g = gorunumuKur(girdi, { gun: "2026-12-01" });
    expect(g.ekipSatirlari).toEqual([
      // Çırak: 1 Ara 1/2, 2 Ara 1/2, 3 Ara 0/2 → ortalama %33,3
      {
        ad: "Çırak",
        uyeSayisi: 2,
        kisiSayisi: 1,
        oran: 50,
        ortalama: 100 / 3,
      },
      // Marketplace: 1 Ara 1/1, 2 Ara 0/1, 3 Ara 0/1
      {
        ad: "Marketplace",
        uyeSayisi: 1,
        kisiSayisi: 1,
        oran: 100,
        ortalama: 100 / 3,
      },
    ]);
  });

  it("geçersiz ya da gelecek gün varsayılana düşer", () => {
    expect(gorunumuKur(girdi, { gun: "2026-12-04" }).seciliGun).toBe(
      "2026-12-03",
    );
    expect(gorunumuKur(girdi, { gun: "abc" }).seciliGun).toBe("2026-12-03");
  });

  it("tarih aralığı tabloyu, ortalamayı ve grafiği daraltır", () => {
    const g = gorunumuKur(girdi, {
      baslangic: "2026-12-02",
      bitis: "2026-12-03",
    });
    expect(g.gunler.map((x) => x.gun)).toEqual(["2026-12-02", "2026-12-03"]);
    expect(g.grafik[0].noktalar.map((n) => n.gun)).toEqual([
      "2026-12-02",
      "2026-12-03",
    ]);
    expect(g.ekipSatirlari[0].ortalama).toBe(25);
  });

  it("grafik varsayılanda başından bugüne, yalnızca program geneli", () => {
    const g = gorunumuKur(girdi, {});
    expect(g.grafik).toHaveLength(1);
    expect(g.grafik[0].noktalar.map((n) => n.gun)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
    ]);
  });

  it("karşılaştırılan ekip adresten; bilinmeyen ad yok sayılır", () => {
    expect(
      gorunumuKur(girdi, { karsilastir: "Marketplace" }).grafik.map(
        (s) => s.ad,
      ),
    ).toEqual(["Program geneli", "Marketplace"]);
    expect(gorunumuKur(girdi, { karsilastir: "Yok" }).grafik).toHaveLength(1);
  });

  it("birden çok ekip karşılaştırılabilir; seriler ekip sırasıyla", () => {
    const g = gorunumuKur(girdi, {
      karsilastir: ["Marketplace", "Yok", girdi.ekipler[0].ad],
    });
    const beklenen = [...girdi.ekipler]
      .map((e) => e.ad)
      .sort((a, b) => a.localeCompare(b, "tr"))
      .filter((ad) => ad === "Marketplace" || ad === girdi.ekipler[0].ad);
    expect(g.karsilastirilanlar).toEqual(beklenen);
    expect(g.grafik.map((s) => s.ad)).toEqual(["Program geneli", ...beklenen]);
  });

  it("program günü yoksa gün seçimi ve ekip tablosu boş", () => {
    const g = gorunumuKur({ ...girdi, programGunleri: [] }, {});
    expect(g.gunler).toEqual([]);
    expect(g.seciliGun).toBeNull();
    expect(g.ekipSatirlari).toEqual([]);
    expect(g.aralik).toBeNull();
  });
});
