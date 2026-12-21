import { describe, expect, it } from "vitest";

import {
  KARSILASTIRILAMAZ_METNI,
  puanDegisimiMetni,
  seviyeListesiAyniMi,
  seviyePuanDegisimi,
  varsayilanSprintler,
  type KarsilastirilanSprint,
  type SeviyeSonucu,
  type SeviyeTanimi,
} from "./seviye-degisimi";

const S1: KarsilastirilanSprint = {
  id: "s1",
  ad: "Sprint 1",
  baslangic: "2026-11-19",
};
const S2: KarsilastirilanSprint = {
  id: "s2",
  ad: "Sprint 2",
  baslangic: "2026-11-25",
};
const S3: KarsilastirilanSprint = {
  id: "s3",
  ad: "Sprint 3",
  baslangic: "2026-11-30",
};

const LISTE: SeviyeTanimi[] = [
  { etiket: "A", sira: 1 },
  { etiket: "B", sira: 2 },
  { etiket: "C", sira: 3 },
];

function sonuc(
  sprintId: string,
  seviye: string | null,
  ek: Partial<SeviyeSonucu> = {},
): SeviyeSonucu {
  return {
    sprintId,
    katilimciId: "ali",
    yetkinlik: "İletişim",
    tur: "yetkinlik",
    kaynak: "system",
    rol: "mentor",
    tanim: "v1",
    seviye,
    puan: null,
    ...ek,
  };
}

const listeler = (m: Record<string, SeviyeTanimi[]> = {}) =>
  new Map(Object.entries({ s1: LISTE, s2: LISTE, s3: LISTE, ...m }));

describe("seviyePuanDegisimi (T-3.4)", () => {
  it("ilk sprintte A, ikinci sprintte B: 'A → B' ve gelişim", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [sonuc("s1", "A"), sonuc("s2", "B")],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar).toHaveLength(1);
    expect(r.karsilastirmalar[0].seviye).toEqual({
      durum: "gecis",
      metin: "A → B",
      yon: "gelisim",
    });
  });

  it("değişmeyen 'aynı', düşen 'gerileme'", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [
        sonuc("s1", "B"),
        sonuc("s2", "B"),
        sonuc("s1", "C", { katilimciId: "ayse" }),
        sonuc("s2", "A", { katilimciId: "ayse" }),
      ],
      seviyeListeleri: listeler(),
    });
    const yon = (id: string) => {
      const s = r.karsilastirmalar.find((k) => k.katilimciId === id)!.seviye;
      return s.durum === "gecis" ? [s.metin, s.yon] : s.durum;
    };
    expect(yon("ali")).toEqual(["B → B", "ayni"]);
    expect(yon("ayse")).toEqual(["C → A", "gerileme"]);
  });

  it("ardışık olmayan iki sprint de karşılaştırılır; sıra başlangıç tarihine göre", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S3, S1], // ters verildi
      sonuclar: [sonuc("s1", "A"), sonuc("s2", "C"), sonuc("s3", "B")],
      seviyeListeleri: listeler(),
    });
    expect([r.ilk.id, r.son.id]).toEqual(["s1", "s3"]);
    expect(r.karsilastirmalar[0].seviye).toMatchObject({ metin: "A → B" });
  });

  it("puanlar varsa yan yana ve farkıyla; yeniden hesaplanmaz", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [
        sonuc("s1", "A", { puan: 3.5 }),
        sonuc("s2", "B", { puan: 4.2 }),
      ],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar[0].puan).toEqual({
      ilk: 3.5,
      son: 4.2,
      fark: 0.7,
    });
    expect(puanDegisimiMetni(r.karsilastirmalar[0].puan)).toBe(
      "3,5 → 4,2 (+0,7)",
    );
  });

  it("puan yoksa yalnızca seviye değişimi döner", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [sonuc("s1", "A"), sonuc("s2", "B")],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar[0].puan).toEqual({
      ilk: null,
      son: null,
      fark: null,
    });
    expect(puanDegisimiMetni(r.karsilastirmalar[0].puan)).toBe("— → —");
  });

  it("seçilen sprintlerden birinde sonucu olmayan katılımcıda o sprintin değeri boş", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [sonuc("s2", "B", { puan: 4 })],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar[0]).toMatchObject({
      ilkSeviye: null,
      sonSeviye: "B",
      seviye: { durum: "yok" },
      puan: { ilk: null, son: 4, fark: null },
    });
  });

  it("kaynağı, türü, rolü ya da yetkinlik tanımı farklı iki sonuç karşılaştırılmaz", () => {
    for (const fark of [
      { kaynak: "peer_import" },
      { tur: "teknik" },
      { rol: "teammate" },
      { tanim: "v2" },
      { yetkinlik: "Liderlik" },
    ]) {
      const r = seviyePuanDegisimi({
        sprintler: [S1, S2],
        sonuclar: [sonuc("s1", "A"), sonuc("s2", "B", fark)],
        seviyeListeleri: listeler(),
      });
      expect(r.karsilastirmalar).toHaveLength(2);
      expect(r.karsilastirmalar.every((k) => k.seviye.durum === "yok")).toBe(
        true,
      );
    }
  });

  it("seviyeler değerlendirici rolüne göre ayrı karşılaştırılır", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [
        sonuc("s1", "A", { rol: "mentor" }),
        sonuc("s2", "C", { rol: "mentor" }),
        sonuc("s1", "B", { rol: "self" }),
        sonuc("s2", "B", { rol: "self" }),
      ],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar.map((k) => [k.rol, k.seviye])).toEqual([
      ["mentor", { durum: "gecis", metin: "A → C", yon: "gelisim" }],
      ["self", { durum: "gecis", metin: "B → B", yon: "ayni" }],
    ]);
  });

  it("seviye listesi değişmişse geçiş dönmez; 'karşılaştırılamaz' ve puan değişimi döner", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [
        sonuc("s1", "A", { puan: 3 }),
        sonuc("s2", "Yeni", { puan: 3.5 }),
      ],
      seviyeListeleri: listeler({
        s2: [
          { etiket: "Yeni", sira: 1 },
          { etiket: "B", sira: 2 },
        ],
      }),
    });
    expect(r.seviyeListesiAyni).toBe(false);
    expect(r.karsilastirmalar[0].seviye).toEqual({
      durum: "karsilastirilamaz",
      metin: KARSILASTIRILAMAZ_METNI,
    });
    expect(r.karsilastirmalar[0].puan.fark).toBe(0.5);
  });

  it("akran eşiği altında boş gelen değer boş döner", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [
        sonuc("s1", "B", { rol: "teammate", puan: 4 }),
        sonuc("s2", null, { rol: "teammate", puan: null }),
      ],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar[0]).toMatchObject({
      ilkSeviye: "B",
      sonSeviye: null,
      seviye: { durum: "yok" },
      puan: { ilk: 4, son: null, fark: null },
    });
  });

  it("seçilmeyen sprintin sonucu girmez", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S3],
      sonuclar: [sonuc("s2", "C", { katilimciId: "can" })],
      seviyeListeleri: listeler(),
    });
    expect(r.karsilastirmalar).toEqual([]);
  });

  it("seviye listesi gelmemiş sprintte seviye karşılaştırması yok (karşılaştırılamaz denmez)", () => {
    const r = seviyePuanDegisimi({
      sprintler: [S1, S2],
      sonuclar: [sonuc("s1", "A"), sonuc("s2", "B")],
      seviyeListeleri: new Map(),
    });
    expect(r.karsilastirmalar[0].seviye).toEqual({ durum: "yok" });
  });
});

describe("seviyeListesiAyniMi", () => {
  it("aynı etiketler aynı sıralarla ise aynı; sıra ya da etiket farklıysa değil", () => {
    expect(seviyeListesiAyniMi(LISTE, [...LISTE].reverse())).toBe(true);
    expect(
      seviyeListesiAyniMi(LISTE, [
        { etiket: "A", sira: 1 },
        { etiket: "C", sira: 2 },
        { etiket: "B", sira: 3 },
      ]),
    ).toBe(false);
    expect(seviyeListesiAyniMi(LISTE, LISTE.slice(0, 2))).toBe(false);
    expect(seviyeListesiAyniMi([], [])).toBe(false);
  });
});

describe("varsayilanSprintler", () => {
  it("başlamış son iki sprint (ardışık), başlangıç tarihine göre", () => {
    expect(varsayilanSprintler([S3, S1, S2], "2026-12-01")).toEqual([S2, S3]);
    expect(varsayilanSprintler([S3, S1, S2], "2026-11-26")).toEqual([S1, S2]);
    expect(varsayilanSprintler([S1, S2], "2026-11-20")).toBeNull();
  });
});

describe("puanDegisimiMetni", () => {
  it("düşüş ve değişmeyen", () => {
    expect(puanDegisimiMetni({ ilk: 4.2, son: 3.5, fark: -0.7 })).toBe(
      "4,2 → 3,5 (−0,7)",
    );
    expect(puanDegisimiMetni({ ilk: 4, son: 4, fark: 0 })).toBe("4 → 4 (0)");
    expect(puanDegisimiMetni({ ilk: 4, son: null, fark: null })).toBe("4 → —");
  });
});
