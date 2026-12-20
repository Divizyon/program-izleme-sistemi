import { describe, expect, it } from "vitest";

import {
  baslangicGunu,
  ekipGunOranlari,
  gunlukOranlar,
  type OranGirdisi,
  type OranKatilimcisi,
  ortalamaOran,
} from "./gunluk-aktiflik-orani";

const katilimci = (
  id: string,
  ekipId: string,
  giris: string,
  degisiklik: Partial<OranKatilimcisi> = {},
): OranKatilimcisi => ({
  id,
  etkin: true,
  uyelikler: [{ ekipId, giris, cikis: null }],
  ...degisiklik,
});

const kisi = (kullaniciId: string, gunler: string[], eslesti = true) => ({
  kullaniciId,
  eslesti,
  gunler,
});

function girdi(degisiklik: Partial<OranGirdisi> = {}): OranGirdisi {
  return {
    programGunleri: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"],
    bugun: "2026-12-03",
    katilimcilar: [
      katilimci("a1", "A", "2026-12-01"),
      katilimci("a2", "A", "2026-12-01"),
      katilimci("b1", "B", "2026-12-01"),
      // b2 programa 2 Aralık'ta başladı.
      katilimci("b2", "B", "2026-12-02"),
    ],
    kisiler: [
      kisi("a1", ["2026-12-01", "2026-12-02"]),
      kisi("b1", ["2026-12-01"]),
      kisi("b2", ["2026-12-02"]),
    ],
    ...degisiklik,
  };
}

describe("gunlukOranlar · program günü (US-1)", () => {
  it("her gün için kişi sayısı ve oran; payda o gün programa başlamış katılımcılar", () => {
    const gunler = gunlukOranlar(girdi());
    expect(gunler.slice(0, 3)).toEqual([
      {
        gun: "2026-12-01",
        gelecek: false,
        kisiSayisi: 2,
        payda: 3,
        oran: (2 / 3) * 100,
      },
      { gun: "2026-12-02", gelecek: false, kisiSayisi: 2, payda: 4, oran: 50 },
      { gun: "2026-12-03", gelecek: false, kisiSayisi: 0, payda: 4, oran: 0 },
    ]);
  });

  it("kaydı olmayan günde 0, gelmemiş günde boş", () => {
    const gunler = gunlukOranlar(girdi());
    expect(gunler[2]).toMatchObject({ kisiSayisi: 0, oran: 0 });
    expect(gunler[3]).toEqual({
      gun: "2026-12-04",
      gelecek: true,
      kisiSayisi: null,
      payda: null,
      oran: null,
    });
  });

  it("aynı kişinin aynı gündeki kayıtları bir kez sayılır", () => {
    const gunler = gunlukOranlar(
      girdi({ kisiler: [kisi("a1", ["2026-12-01", "2026-12-01"])] }),
    );
    expect(gunler[0].kisiSayisi).toBe(1);
  });

  it("devre dışı katılımcı ne paya ne paydaya girer", () => {
    const g = girdi();
    const gunler = gunlukOranlar({
      ...g,
      katilimcilar: g.katilimcilar.map((k) =>
        k.id === "a1" ? { ...k, etkin: false } : k,
      ),
    });
    expect(gunler[0]).toMatchObject({ kisiSayisi: 1, payda: 2, oran: 50 });
  });

  it("eşleşmeyen kayıt program geneline girer, paydaya girmez", () => {
    const g = girdi();
    const gunler = gunlukOranlar({
      ...g,
      kisiler: [...g.kisiler, kisi("x9", ["2026-12-03"], false)],
    });
    expect(gunler[2]).toMatchObject({ kisiSayisi: 1, payda: 4, oran: 25 });
  });

  it("ortak listede olup katılımcı olmayan kişi (ör. mentor) sayılmaz", () => {
    const g = girdi();
    const gunler = gunlukOranlar({
      ...g,
      kisiler: [...g.kisiler, kisi("m1", ["2026-12-03"], true)],
    });
    expect(gunler[2].kisiSayisi).toBe(0);
  });

  it("silinen girdi sayıya girmez (T-2.2 kişinin o gününü vermez)", () => {
    // Tek girdisi silinen b2'nin 2 Aralık'ı T-2.2 sonucunda yoktur.
    const g = girdi();
    const gunler = gunlukOranlar({
      ...g,
      kisiler: g.kisiler.filter((k) => k.kullaniciId !== "b2"),
    });
    expect(gunler[1].kisiSayisi).toBe(1);
  });
});

describe("gunlukOranlar · ekipten ayrılan", () => {
  it("ayrıldığı günden sonra program geneli paydasına girmez", () => {
    const gunler = gunlukOranlar(
      girdi({
        katilimcilar: [
          katilimci("a1", "A", "2026-12-01"),
          katilimci("a2", "A", "2026-12-01", {
            uyelikler: [
              { ekipId: "A", giris: "2026-12-01", cikis: "2026-12-02" },
            ],
          }),
        ],
        kisiler: [kisi("a1", ["2026-12-01", "2026-12-02"])],
      }),
    );
    expect(gunler.slice(0, 2).map((g) => g.payda)).toEqual([2, 1]);
  });
});

describe("gunlukOranlar · ekip seçimi (US-2)", () => {
  it("ekip seçilince göstergeler o ekibe daralır, eşleşmeyen girmez", () => {
    const g = girdi();
    const gunler = gunlukOranlar(
      { ...g, kisiler: [...g.kisiler, kisi("x9", ["2026-12-01"], false)] },
      new Set(["A"]),
    );
    expect(gunler[0]).toMatchObject({ kisiSayisi: 1, payda: 2, oran: 50 });
    expect(gunler[1]).toMatchObject({ kisiSayisi: 1, payda: 2, oran: 50 });
  });

  it("ekip değiştiren katılımcı o gün hangi ekipteyse orada sayılır", () => {
    const g = girdi({
      katilimcilar: [
        {
          id: "a1",
          etkin: true,
          uyelikler: [
            { ekipId: "A", giris: "2026-12-01", cikis: "2026-12-02" },
            { ekipId: "B", giris: "2026-12-02", cikis: null },
          ],
        },
      ],
      kisiler: [kisi("a1", ["2026-12-01", "2026-12-02"])],
    });
    const a = gunlukOranlar(g, new Set(["A"]));
    const b = gunlukOranlar(g, new Set(["B"]));
    expect(a.slice(0, 2).map((x) => x.kisiSayisi)).toEqual([1, 0]);
    expect(b.slice(0, 2).map((x) => x.kisiSayisi)).toEqual([0, 1]);
  });
});

describe("ekipGunOranlari", () => {
  it("seçilen günde her ekibin üye sayısı, kayıt bırakan ve oranı", () => {
    expect(ekipGunOranlari(girdi(), ["A", "B"], "2026-12-02")).toEqual([
      { ekipId: "A", uyeSayisi: 2, kisiSayisi: 1, oran: 50 },
      { ekipId: "B", uyeSayisi: 2, kisiSayisi: 1, oran: 50 },
    ]);
  });

  it("üyesi olmayan ekibin oranı boş", () => {
    expect(ekipGunOranlari(girdi(), ["C"], "2026-12-02")).toEqual([
      { ekipId: "C", uyeSayisi: 0, kisiSayisi: 0, oran: null },
    ]);
  });
});

describe("ortalamaOran", () => {
  it("aralıktaki günlerin oranlarının ortalaması; gelecek ve boş gün girmez", () => {
    const gunler = gunlukOranlar(girdi(), new Set(["A"]));
    // A: 1 Ara 1/2, 2 Ara 1/2, 3 Ara 0/2 → (50 + 50 + 0) / 3
    expect(ortalamaOran(gunler, "2026-12-01", "2026-12-31")).toBeCloseTo(
      100 / 3,
    );
    expect(ortalamaOran(gunler, "2026-12-01", "2026-12-02")).toBe(50);
    expect(ortalamaOran(gunler, "2026-12-04", "2026-12-31")).toBeNull();
  });
});

describe("baslangicGunu", () => {
  it("en erken üyelik girişi; üyelik yoksa null", () => {
    expect(
      baslangicGunu({
        id: "a",
        etkin: true,
        uyelikler: [
          { ekipId: "B", giris: "2026-12-05", cikis: null },
          { ekipId: "A", giris: "2026-11-20", cikis: "2026-12-05" },
        ],
      }),
    ).toBe("2026-11-20");
    expect(baslangicGunu({ id: "a", etkin: true, uyelikler: [] })).toBeNull();
  });
});
