import { describe, expect, it } from "vitest";

import { SAYI_TURLERI } from "@/lib/plan-gerceklesme";
import { PLAN_VERISI_YOK_METNI } from "@/lib/sprint-baslangic-plani";

import {
  listeAnahtari,
  MESAJLAR,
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
