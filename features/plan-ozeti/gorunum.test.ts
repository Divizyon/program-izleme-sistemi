import { describe, expect, it } from "vitest";

import { SAYI_TURLERI } from "@/lib/plan-gerceklesme";
import { PLAN_VERISI_YOK_METNI } from "@/lib/sprint-baslangic-plani";

import {
  degerlendirmeGunuOku,
  listeAnahtari,
  MESAJLAR,
  ozetAdresi,
  ozetGorunumu,
  seciliListe,
  type OzetGirdisi,
} from "./gorunum";

const SPRINT_6 = {
  id: 6,
  programId: 1,
  ad: "Sprint 6",
  baslangic: "2026-12-07",
  bitis: "2026-12-20",
};
const SPRINT_7 = { ...SPRINT_6, id: 7, ad: "Sprint 7" };

// planSatirlarindanKayit ile aynı biçim: veritabanından okunan kayıt.
const kayit = (
  epicler: {
    id: string;
    ekip: string | null;
    ilkTeslimTarihi: string | null;
  }[],
) => ({
  sprintId: 6,
  kayitZamani: "2026-12-07T06:00:00.000Z",
  epicler: epicler.map((e) => ({ ...e, ad: `US ${e.id}` })),
});

const GIRDI: OzetGirdisi = {
  durum: "tamam",
  bugun: "2026-12-10",
  programVar: true,
  aktifSprintler: [
    {
      sprint: SPRINT_6,
      plan: {
        durum: "tamam",
        kayit: kayit([
          { id: "G-1", ekip: "gunluk", ilkTeslimTarihi: "2026-12-08" },
          { id: "G-2", ekip: "gunluk", ilkTeslimTarihi: "2026-12-09" },
          { id: "G-3", ekip: "gunluk", ilkTeslimTarihi: "2026-12-15" },
          { id: "M-1", ekip: "marketplace", ilkTeslimTarihi: "2026-12-10" },
          { id: "A-1", ekip: "gunluk", ilkTeslimTarihi: "2026-12-08" },
        ]),
      },
    },
  ],
  // A-1'in epic etiketi yok: plana girmez (başlangıç planı ekranıyla aynı).
  etiketler: new Map([
    ["G-1", ["gnl-e1"]],
    ["G-2", ["gnl-e1"]],
    ["G-3", ["gnl-e2"]],
    ["M-1", ["mkt-e1"]],
    ["A-1", ["altyapi"]],
  ]),
  guncelDurumlar: new Map([
    ["G-1", { durum: "CLOSED", kapanisZamani: "2026-12-08T09:00:00.000Z" }],
    ["G-2", { durum: "in progress", kapanisZamani: null }],
    ["M-1", { durum: "CLOSED", kapanisZamani: null }],
  ]),
};

describe("ozetGorunumu (T-40.1)", () => {
  it("her aktif sprint için proje başına dört sayı; epic etiketsiz kart sayılmıyor", () => {
    const g = ozetGorunumu(GIRDI);
    if (g.tur !== "ozet" || g.sprintler[0].tur !== "ozet") throw new Error();
    expect(
      g.sprintler[0].projeler.map((p) => [
        p.ekip,
        ...SAYI_TURLERI.map((t) => p.kartlar[t].length),
      ]),
    ).toEqual([
      ["gunluk", 3, 2, 1, 1],
      ["marketplace", 1, 1, 1, 0],
    ]);
  });

  it("planı olmayan aktif sprint kendi satırında mesajla görünüyor", () => {
    const g = ozetGorunumu({
      ...GIRDI,
      aktifSprintler: [
        ...GIRDI.aktifSprintler!,
        { sprint: SPRINT_7, plan: { durum: "tamam", kayit: null } },
      ],
    });
    if (g.tur !== "ozet") throw new Error();
    expect(g.sprintler[1]).toEqual({
      sprint: SPRINT_7,
      tur: "mesaj",
      metin: PLAN_VERISI_YOK_METNI,
    });
  });

  it("boş durumlar", () => {
    expect(ozetGorunumu({ durum: "hata" })).toEqual({
      tur: "mesaj",
      metin: MESAJLAR.hata,
    });
    expect(ozetGorunumu({ ...GIRDI, programVar: false })).toEqual({
      tur: "mesaj",
      metin: MESAJLAR.programYok,
    });
    expect(ozetGorunumu({ ...GIRDI, aktifSprintler: [] })).toEqual({
      tur: "mesaj",
      metin: MESAJLAR.aktifSprintYok,
    });
    const sprintMesaji = (plan: OzetGirdisi["aktifSprintler"]) => {
      const g = ozetGorunumu({ ...GIRDI, aktifSprintler: plan });
      return g.tur === "ozet" && g.sprintler[0].tur === "mesaj"
        ? g.sprintler[0].metin
        : null;
    };
    expect(
      sprintMesaji([{ sprint: SPRINT_6, plan: { durum: "tablo_yok" } }]),
    ).toBe(MESAJLAR.tabloYok);
    expect(
      sprintMesaji([{ sprint: SPRINT_6, plan: { durum: "hata", mesaj: "x" } }]),
    ).toBe(MESAJLAR.planOkunamadi);
    expect(
      sprintMesaji([
        { sprint: SPRINT_6, plan: { durum: "tamam", kayit: { bozuk: true } } },
      ]),
    ).toBe(MESAJLAR.planOkunamadi);
    expect(
      sprintMesaji([
        {
          sprint: SPRINT_6,
          plan: {
            durum: "tamam",
            kayit: kayit([
              { id: "A-1", ekip: "gunluk", ilkTeslimTarihi: "2026-12-08" },
            ]),
          },
        },
      ]),
    ).toBe(MESAJLAR.epicYok);
  });
});

describe("seciliListe: bir sayıya tıklayınca açılan liste", () => {
  const g = ozetGorunumu(GIRDI);

  it("listedeki kart sayısı tıklanan sayıyla aynı", () => {
    if (g.tur !== "ozet" || g.sprintler[0].tur !== "ozet") throw new Error();
    for (const proje of g.sprintler[0].projeler) {
      for (const tur of SAYI_TURLERI) {
        const liste = seciliListe(g, listeAnahtari(6, proje.ekip, tur));
        expect(liste?.kartlar).toHaveLength(proje.kartlar[tur].length);
      }
    }
  });

  it("listede doğru kartlar", () => {
    expect(seciliListe(g, "6:gunluk:acik")?.kartlar.map((k) => k.id)).toEqual([
      "G-2",
    ]);
    expect(
      seciliListe(g, "6:gunluk:planlanan")?.kartlar.map((k) => k.id),
    ).toEqual(["G-1", "G-2"]);
  });

  it("özette olmayan değer liste açmıyor", () => {
    for (const deger of [
      undefined,
      "",
      "6:gunluk",
      "6:gunluk:baska",
      "9:gunluk:acik",
      "6:degerlendirme:acik",
    ]) {
      expect(seciliListe(g, deger)).toBeNull();
    }
  });

  it("ekibi eşleşmemiş kartların satırı da açılıyor", () => {
    const ekipsiz = ozetGorunumu({
      ...GIRDI,
      aktifSprintler: [
        {
          sprint: SPRINT_6,
          plan: {
            durum: "tamam",
            kayit: kayit([
              { id: "X-1", ekip: null, ilkTeslimTarihi: "2026-12-08" },
            ]),
          },
        },
      ],
      etiketler: new Map([["X-1", ["pi-e1"]]]),
    });
    expect(
      seciliListe(ekipsiz, listeAnahtari(6, null, "acik"))?.kartlar,
    ).toEqual([expect.objectContaining({ id: "X-1" })]);
  });
});

describe("T-40.2 · geçmiş gün özeti", () => {
  it("degerlendirmeGunuOku geçerli geçmiş günü kabul eder; eksik, bozuk ya da gelecek günde bugüne döner", () => {
    expect(degerlendirmeGunuOku("2026-12-08", "2026-12-10")).toBe("2026-12-08");
    expect(degerlendirmeGunuOku("2026-12-10", "2026-12-10")).toBe("2026-12-10");
    expect(
      degerlendirmeGunuOku(["2026-12-07", "2026-12-08"], "2026-12-10"),
    ).toBe("2026-12-07");
    expect(degerlendirmeGunuOku("2026-12-12", "2026-12-10")).toBe("2026-12-10");
    expect(degerlendirmeGunuOku("2026-02-30", "2026-12-10")).toBe("2026-12-10");
    expect(degerlendirmeGunuOku("gecersiz", "2026-12-10")).toBe("2026-12-10");
    expect(degerlendirmeGunuOku(undefined, "2026-12-10")).toBe("2026-12-10");
  });

  it("seçilen geçmiş günden sonra kapanan kart o gün için açık sayılır", () => {
    const g = ozetGorunumu({
      ...GIRDI,
      bugun: "2026-12-10",
      secilenGun: "2026-12-08",
      guncelDurumlar: new Map([
        // 8 Aralık'ta kapanmış → 8 Aralık'ta tamamlanan
        ["G-1", { durum: "CLOSED", kapanisZamani: "2026-12-08T09:00:00.000Z" }],
        // 9 Aralık'ta kapanmış → 8 Aralık'ta henüz planlanan değil (ilk teslim 9 Aralık)
        ["G-2", { durum: "CLOSED", kapanisZamani: "2026-12-09T09:00:00.000Z" }],
        // M-1 10 Aralık teslim → 8 Aralık'ta planlanan değil
        ["M-1", { durum: "CLOSED", kapanisZamani: "2026-12-10T09:00:00.000Z" }],
      ]),
    });
    if (g.tur !== "ozet" || g.sprintler[0].tur !== "ozet") throw new Error();
    expect(
      g.sprintler[0].projeler.map((p) => [
        p.ekip,
        ...SAYI_TURLERI.map((t) => p.kartlar[t].length),
      ]),
    ).toEqual([
      ["gunluk", 3, 1, 1, 0],
      ["marketplace", 1, 0, 0, 0],
    ]);

    // 9 Aralık'ta G-1 (8 Aralık kapalı) tamamlanan; G-2 10 Aralık'ta kapandıysa 9 Aralık'ta açık!
    const dokuz = ozetGorunumu({
      ...GIRDI,
      bugun: "2026-12-10",
      secilenGun: "2026-12-09",
      guncelDurumlar: new Map([
        ["G-1", { durum: "CLOSED", kapanisZamani: "2026-12-08T09:00:00.000Z" }],
        ["G-2", { durum: "CLOSED", kapanisZamani: "2026-12-10T09:00:00.000Z" }],
      ]),
    });
    if (dokuz.tur !== "ozet" || dokuz.sprintler[0].tur !== "ozet") {
      throw new Error();
    }
    const gunluk = dokuz.sprintler[0].projeler.find((p) => p.ekip === "gunluk");
    expect(SAYI_TURLERI.map((t) => gunluk?.kartlar[t].length)).toEqual([
      3, 2, 1, 1,
    ]);
    expect(gunluk?.kartlar.acik.map((k) => k.id)).toEqual(["G-2"]);
  });

  it("geçmiş gün seçiliyken sprint ya da program yoksa gün bazlı mesaj döner", () => {
    expect(
      ozetGorunumu({
        ...GIRDI,
        bugun: "2026-12-10",
        secilenGun: "2026-12-01",
        aktifSprintler: [],
      }),
    ).toEqual({ tur: "mesaj", metin: MESAJLAR.secilenGundeSprintYok });

    expect(
      ozetGorunumu({
        ...GIRDI,
        bugun: "2026-12-10",
        secilenGun: "2026-11-01",
        programVar: false,
      }),
    ).toEqual({ tur: "mesaj", metin: MESAJLAR.secilenGundeProgramYok });
  });

  it("ozetAdresi geçmiş gün seçiliyken ?tarih= parametresini korur", () => {
    expect(
      ozetAdresi({
        secilenGun: "2026-12-08",
        bugun: "2026-12-10",
        liste: "6:gunluk:acik",
      }),
    ).toBe(
      "/program/ozet?tarih=2026-12-08&liste=6%3Agunluk%3Aacik#kart-listesi",
    );

    expect(
      ozetAdresi({
        secilenGun: "2026-12-08",
        bugun: "2026-12-10",
      }),
    ).toBe("/program/ozet?tarih=2026-12-08");

    expect(
      ozetAdresi({
        secilenGun: "2026-12-10",
        bugun: "2026-12-10",
      }),
    ).toBe("/program/ozet");
  });
});
