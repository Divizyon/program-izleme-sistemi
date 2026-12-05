import { describe, expect, it } from "vitest";

import {
  degisenGorevler,
  gorevDegistiMi,
  kaynakGuncellenme,
} from "./degisiklik-algilama";

// 2026-12-04T10:00:00.000Z ve bir dakika sonrası, ClickUp'ın verdiği biçimde.
const T0 = "1796378400000";
const T1 = "1796378460000";
const T0_ISO = "2026-12-04T10:00:00.000Z";

describe("kaynakGuncellenme", () => {
  it("ClickUp milisaniye metnini UTC ISO zamanına çevirir", () => {
    expect(kaynakGuncellenme(T0)).toBe(T0_ISO);
    expect(kaynakGuncellenme(Number(T0))).toBe(T0_ISO);
  });

  it.each([[undefined], [null], [""], ["tarih değil"]])(
    "%j okunamaz, null döner",
    (deger) => {
      expect(kaynakGuncellenme(deger)).toBeNull();
    },
  );
});

describe("gorevDegistiMi", () => {
  it("ClickUp zamanı saklanandan sonraysa değişmiştir", () => {
    expect(gorevDegistiMi(T1, T0_ISO)).toBe(true);
  });

  it("eşitse değişmemiştir", () => {
    expect(gorevDegistiMi(T0, T0_ISO)).toBe(false);
    expect(gorevDegistiMi(T0, new Date(T0_ISO))).toBe(false);
  });

  it("daha eskiyse değişmemiştir", () => {
    expect(gorevDegistiMi(T0, "2026-12-04T10:05:00Z")).toBe(false);
  });

  it("saklanan zaman saat dilimiyle yazılmış olsa da aynı anı tanır", () => {
    // 13:00 İstanbul = 10:00 UTC
    expect(gorevDegistiMi(T0, "2026-12-04T13:00:00+03:00")).toBe(false);
  });

  it.each([
    [undefined, T0_ISO],
    ["bozuk", T0_ISO],
    [T0, null],
    [T0, "bozuk"],
  ])("okunamayan zamanda (%j, %j) güvenli tarafta kalır: değişti", (a, b) => {
    expect(gorevDegistiMi(a, b)).toBe(true);
  });
});

describe("degisenGorevler", () => {
  it("yeni ve değişen görevleri döner, değişmeyeni atlar, sırayı korur", () => {
    const gorevler = [
      { id: "yeni", date_updated: T0 },
      { id: "ayni", date_updated: T0 },
      { id: "degisen", date_updated: T1 },
    ];
    const saklananlar = new Map([
      ["ayni", T0_ISO],
      ["degisen", T0_ISO],
    ]);
    expect(degisenGorevler(gorevler, saklananlar).map((g) => g.id)).toEqual([
      "yeni",
      "degisen",
    ]);
  });

  it("görevin diğer alanlarını olduğu gibi döner", () => {
    const gorev = { id: "a", date_updated: T1, name: "Görev", extra: 1 };
    expect(degisenGorevler([gorev], new Map())).toEqual([gorev]);
  });
});

// Tamamlanma koşullarının canlandırması: bellekteki bir tabloya aktarım
// iki kez çalıştırılır. Upsert, gerçek aktarımda T-0.2'deki ortak fonksiyonla
// yapılacak; burada yalnızca değişiklik algılamanın etkisi gösteriliyor.
describe("iki aktarım üst üste çalışınca", () => {
  type Satir = { ad: string; kaynak_guncellenme: string; updated_at: number };
  type Gorev = { id: string; name: string; date_updated: string };

  function aktar(tablo: Map<string, Satir>, gorevler: Gorev[], saat: number) {
    const saklananlar = new Map(
      [...tablo].map(([id, s]) => [id, s.kaynak_guncellenme]),
    );
    for (const g of degisenGorevler(gorevler, saklananlar)) {
      tablo.set(g.id, {
        ad: g.name,
        kaynak_guncellenme: kaynakGuncellenme(g.date_updated)!,
        updated_at: saat,
      });
    }
  }

  it("değişmeyen görevin satırı aynı updated_at değerinde kalır", () => {
    const tablo = new Map<string, Satir>();
    const gorevler = [{ id: "g1", name: "Görev", date_updated: T0 }];

    aktar(tablo, gorevler, 1);
    aktar(tablo, gorevler, 2);

    expect(tablo.get("g1")?.updated_at).toBe(1);
  });

  it("değişen görev güncellenir, yeni satır oluşmaz", () => {
    const tablo = new Map<string, Satir>();

    aktar(tablo, [{ id: "g1", name: "Eski ad", date_updated: T0 }], 1);
    aktar(tablo, [{ id: "g1", name: "Yeni ad", date_updated: T1 }], 2);

    expect(tablo.size).toBe(1);
    expect(tablo.get("g1")).toEqual({
      ad: "Yeni ad",
      kaynak_guncellenme: "2026-12-04T10:01:00.000Z",
      updated_at: 2,
    });
  });

  // AC-10.4: webhook'lar sırasız gelebilir.
  it("önce yeni sonra eski tarihli değişiklik gelirse görevde yeni değer kalır", () => {
    const tablo = new Map<string, Satir>();

    aktar(tablo, [{ id: "g1", name: "Yeni ad", date_updated: T1 }], 1);
    aktar(tablo, [{ id: "g1", name: "Eski ad", date_updated: T0 }], 2);

    expect(tablo.size).toBe(1);
    expect(tablo.get("g1")).toEqual({
      ad: "Yeni ad",
      kaynak_guncellenme: "2026-12-04T10:01:00.000Z",
      updated_at: 1,
    });
  });

  it("güncellemeden sonra eski değişiklik yeniden gelirse yeni değer korunur", () => {
    const tablo = new Map<string, Satir>();

    aktar(tablo, [{ id: "g1", name: "İlk ad", date_updated: T0 }], 1);
    aktar(tablo, [{ id: "g1", name: "Yeni ad", date_updated: T1 }], 2);
    aktar(tablo, [{ id: "g1", name: "İlk ad", date_updated: T0 }], 3);

    expect(tablo.get("g1")?.ad).toBe("Yeni ad");
    expect(tablo.get("g1")?.updated_at).toBe(2);
  });
});
