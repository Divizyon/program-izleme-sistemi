import { describe, expect, it } from "vitest";

import { gorevleriAyir, type ClickupGorevi } from "./gorev-ayirma";

function gorev(i: number) {
  return { id: `g${i}`, name: `Görev ${i}` };
}

describe("gorevleriAyir", () => {
  it("10 görevden 2'si geçersizse 8'ini döner, 2'sini atlar", () => {
    const gorevler: unknown[] = Array.from({ length: 10 }, (_, i) =>
      gorev(i + 1),
    );
    gorevler[2] = { name: "Kimliksiz görev" };
    gorevler[6] = { id: "g7", name: "" };

    const sonuc = gorevleriAyir(gorevler);

    expect(sonuc.gecerliGorevler).toHaveLength(8);
    expect(sonuc.atlananGorevSayisi).toBe(2);
    expect(sonuc.gecerliGorevler.map((g) => g.id)).toEqual([
      "g1",
      "g2",
      "g4",
      "g5",
      "g6",
      "g8",
      "g9",
      "g10",
    ]);
  });

  it("atlanan görevleri sırası, kimliği ve hata koduyla raporlar", () => {
    const sonuc = gorevleriAyir([
      gorev(1),
      { name: "Kimliksiz görev" },
      { id: "g3", name: "   " },
    ]);

    expect(sonuc.hatalar).toEqual([
      {
        sira: 2,
        gorevId: null,
        alan: "id",
        kod: "E09",
        mesaj: "Görev kimliği eksik",
      },
      {
        sira: 3,
        gorevId: "g3",
        alan: "name",
        kod: "E10",
        mesaj: "Görev adı eksik",
      },
    ]);
  });

  it("kimliği ve adı eksik görev tek görev sayılır, iki hatası birlikte yazılır", () => {
    const sonuc = gorevleriAyir([{}]);

    expect(sonuc.atlananGorevSayisi).toBe(1);
    expect(sonuc.hatalar.map((h) => h.kod)).toEqual(["E09", "E10"]);
  });

  it("kimliği metin olmayan görev E02 alır, kimliği raporda boş kalır", () => {
    const sonuc = gorevleriAyir([{ id: 42, name: "Görev" }]);

    expect(sonuc.hatalar).toEqual([
      {
        sira: 1,
        gorevId: null,
        alan: "id",
        kod: "E02",
        mesaj: "Alanın biçimi hatalı",
      },
    ]);
  });

  it("nesne olmayan kayıt diğerlerini engellemez", () => {
    const sonuc = gorevleriAyir([null, "bozuk", gorev(3)]);

    expect(sonuc.gecerliGorevler.map((g) => g.id)).toEqual(["g3"]);
    expect(sonuc.atlananGorevSayisi).toBe(2);
    expect(sonuc.hatalar.map((h) => [h.sira, h.kod, h.alan])).toEqual([
      [1, "E02", ""],
      [2, "E02", ""],
    ]);
  });

  it("geçerli görevin diğer alanları korunur, kimlik ve ad kırpılır", () => {
    const sonuc = gorevleriAyir([
      { id: " g1 ", name: " Görev ", date_updated: "1796378400000" },
    ]);

    expect(sonuc.gecerliGorevler).toEqual([
      { id: "g1", name: "Görev", date_updated: "1796378400000" },
    ]);
  });

  it("boş listede hiçbir şey dönmez", () => {
    expect(gorevleriAyir([])).toEqual({
      gecerliGorevler: [],
      hatalar: [],
      atlananGorevSayisi: 0,
    });
  });
});

// Anlık değişikliklerin (T-10.2) canlandırması: her değişiklik geldiği anda
// ayrı ayrı işlenir. Gerçek işleme T-10.2'de yazılacak; burada geçersiz bir
// değişikliğin arkasından gelenleri engellemediği gösteriliyor.
describe("anlık değişiklikler tek tek gelince", () => {
  function isle(degisiklikler: unknown[]) {
    const tablo = new Map<string, ClickupGorevi>();
    const rapor = [];
    for (const degisiklik of degisiklikler) {
      const { gecerliGorevler, hatalar } = gorevleriAyir([degisiklik]);
      for (const g of gecerliGorevler) tablo.set(g.id, g);
      rapor.push(...hatalar);
    }
    return { tablo, rapor };
  }

  it("geçersiz değişiklikten sonra gelen geçerli değişiklik işlenir", () => {
    const { tablo, rapor } = isle([
      { id: "g1", name: "" },
      { id: "g2", name: "Yeni ad" },
    ]);

    expect(tablo.has("g1")).toBe(false);
    expect(tablo.get("g2")?.name).toBe("Yeni ad");
    expect(rapor.map((h) => [h.gorevId, h.kod])).toEqual([["g1", "E10"]]);
  });

  it("geçerli görevin geçersiz değişikliği saklanan değeri bozmaz", () => {
    const { tablo, rapor } = isle([
      { id: "g1", name: "İlk ad" },
      { id: "g1", name: "  " },
      { id: "g2", name: "Başka görev" },
    ]);

    expect(tablo.get("g1")?.name).toBe("İlk ad");
    expect(tablo.get("g2")?.name).toBe("Başka görev");
    expect(rapor).toHaveLength(1);
  });
});
