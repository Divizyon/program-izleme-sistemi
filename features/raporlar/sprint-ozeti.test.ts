import { describe, expect, it } from "vitest";

import type { EkipKarti, EkipListesiGirdisi, Sprint } from "@/lib/ekip-listesi";
import { VERI_YOK } from "@/lib/rapor-kurallari";
import type { OkunanUyari } from "@/lib/uyari-kayit";

import {
  GERIDE_EKIP_YOK,
  raporSprintleri,
  SPRINTTE_IS_YOK,
  SPRINTTE_UYARI_YOK,
  seciliSprint,
  sprintOzeti,
  sprintDevamOrani,
  sprintEkipDevamlari,
  sprintOzetiBolumleri,
  sprintSecenekleri,
  sprintUyarilari,
  type SprintOzeti,
} from "./sprint-ozeti";

const S3: Sprint = {
  id: 3,
  programId: 1,
  ad: "Sprint 3",
  baslangic: "2026-11-23",
  bitis: "2026-12-06",
};
const S4: Sprint = {
  id: 4,
  programId: 1,
  ad: "Sprint 4",
  baslangic: "2026-12-07",
  bitis: "2026-12-20",
};
const S5: Sprint = {
  id: 5,
  programId: 1,
  ad: "Sprint 5",
  baslangic: "2026-12-21",
  bitis: "2027-01-03",
};

function kart(
  id: string,
  ekip: string,
  sprintId: number,
  durum: string,
  hedefTarih: string | null,
): EkipKarti {
  return { id, tur: "us", durum, hedefTarih, ekip, sprintId };
}

function uretim(kartlar: EkipKarti[]): EkipListesiGirdisi {
  return {
    programlar: [
      { id: 1, ad: "Program", baslangic: "2026-11-01", bitis: "2027-03-01" },
    ],
    ekipler: [
      { anahtar: "a", ad: "Alfa" },
      { anahtar: "b", ad: "Beta" },
    ],
    sprintler: [S3, S4, S5],
    ekipSprintleri: [
      { ekip: "a", sprintId: 4 },
      { ekip: "b", sprintId: 4 },
    ],
    kartlar,
    bugun: "2026-12-17",
    simdi: "2026-12-17T12:00:00+03:00",
  };
}

function uyari(
  id: string,
  ilkGorulme: string,
  kararDurumu: "pending" | "decided",
): OkunanUyari {
  return {
    id,
    tur: "ekip_geride",
    konu: { tur: "ekip", id: "a" },
    ekipRef: "a",
    aciklama: "Açıklama",
    deger: 1,
    esik: null,
    baglanti: "/program",
    ilkGorulme,
    sonGorulme: ilkGorulme,
    durum: "acik",
    kapanma: null,
    kapanmaNedeni: null,
    kararDurumu,
    kararNotu: null,
  };
}

const SIMDI = new Date("2026-12-17T12:00:00+03:00");

function ozet(
  sprint: Sprint | null,
  kartlar: EkipKarti[] = [],
  ek: Partial<Parameters<typeof sprintOzeti>[0]> = {},
): SprintOzeti {
  return sprintOzeti({
    sprint,
    uretim: uretim(kartlar),
    planDegisikligi: null,
    uyarilar: [],
    devamOrani: null,
    simdi: SIMDI,
    veriTarihi: SIMDI,
    ...ek,
  });
}

function tamam(o: SprintOzeti) {
  if (o.tur !== "ozet") throw new Error(`özet bekleniyordu: ${o.tur}`);
  return o;
}

describe("sprint listesi", () => {
  it("bütün sprintler ad ve tarih aralığıyla, en yeni üstte", () => {
    const s = sprintSecenekleri([S3, S5, S4]);
    expect(s.map((x) => x.deger)).toEqual(["5", "4", "3"]);
    expect(s[1].etiket).toContain("Sprint 4");
    expect(s[1].etiket).toContain("–");
  });

  it("adresteki sprint listede yoksa seçilmemiş sayılır", () => {
    expect(seciliSprint("4", [S3, S4])).toBe(S4);
    expect(seciliSprint("9", [S3, S4])).toBeNull();
    expect(seciliSprint("abc", [S3, S4])).toBeNull();
    expect(seciliSprint(undefined, [S3, S4])).toBeNull();
  });
});

describe("raporSprintleri", () => {
  const sprint = (
    id: number,
    programId: number,
    baslangic: string,
    bitis: string,
  ): Sprint => ({ id, programId, ad: `S${id}`, baslangic, bitis });
  // 1 ve 2 bitişik program dönemleri; 9, 2 ile aynı gün başlayan kısa Demo dönemi.
  const programlar = [
    { id: 1, ad: "Dönem 1", baslangic: "2026-11-01", bitis: "2026-11-30" },
    { id: 2, ad: "Dönem 2", baslangic: "2026-12-01", bitis: "2027-01-31" },
    { id: 9, ad: "Demo", baslangic: "2026-12-01", bitis: "2026-12-14" },
  ];

  it("yalnız programın başlamış sprintleri, en yenisi önce; Demo girmez", () => {
    const liste = raporSprintleri(
      [
        sprint(10, 1, "2026-11-02", "2026-11-13"),
        sprint(11, 2, "2026-12-07", "2026-12-18"),
        sprint(12, 2, "2026-12-21", "2027-01-01"),
        sprint(13, 2, "2027-01-04", "2027-01-15"),
        sprint(90, 9, "2026-12-09", "2026-12-14"),
      ],
      programlar,
      "2026-12-20",
    );
    expect(liste.map((s) => s.id)).toEqual([11, 10]);
  });

  it("program yoksa boş", () => {
    expect(
      raporSprintleri(
        [sprint(10, 1, "2026-11-02", "2026-11-13")],
        [],
        "2026-12-20",
      ),
    ).toEqual([]);
  });
});

describe("sprintOzeti", () => {
  it("sprint seçilmeden özet yok", () => {
    expect(ozet(null).tur).toBe("secilmedi");
  });

  it("başlamamış sprintte özet yerine 'henüz başlamadı'", () => {
    expect(ozet(S5)).toEqual({ tur: "baslamadi", sprint: S5 });
  });

  it("CLOSED tamamlanan, REJECTED bekleyen; ekip satırları ve toplam", () => {
    const o = tamam(
      ozet(S4, [
        kart("1", "a", 4, "closed", "2026-12-10"),
        kart("2", "a", 4, "REJECTED", "2026-12-30"),
        kart("3", "b", 4, "in progress", "2026-12-30"),
        kart("4", "b", 4, "Closed", null),
        kart("9", "b", 3, "closed", "2026-12-01"), // başka sprint
      ]),
    );
    expect([o.planlanan, o.tamamlanan, o.bekleyen]).toEqual([4, 2, 2]);
    expect(o.ekipler).toEqual([
      { ad: "Alfa", planlanan: 2, tamamlanan: 1, bekleyen: 1 },
      { ad: "Beta", planlanan: 2, tamamlanan: 1, bekleyen: 1 },
    ]);
    expect(o.planUyumu).toBe(50);
  });

  it("süren sprintte 'Sprint devam ediyor' ve verinin tarihi", () => {
    const o = tamam(ozet(S4));
    expect(o.devam?.metin).toBe("Sprint devam ediyor");
    expect(o.devam?.veriTarihi).toBeTruthy();
  });

  it("biten sprintte devam notu yok", () => {
    expect(tamam(ozet(S3)).devam).toBeNull();
  });

  it("boş sprintte 'Bu sprintte iş yok', plan uyumu yok", () => {
    const o = tamam(ozet(S4));
    expect(o.planUyumu).toBeNull();
    const isler = sprintOzetiBolumleri(o)[0];
    expect(isler.satirlar).toEqual([["İşler", SPRINTTE_IS_YOK]]);
  });

  it("geride kalan ekip: hedef günü geçmiş açık kartı olan ekip", () => {
    const o = tamam(
      ozet(S4, [
        kart("1", "a", 4, "in progress", "2026-12-10"),
        kart("2", "b", 4, "in progress", "2026-12-19"),
      ]),
    );
    expect(o.gerideEkipler).toEqual(["Alfa"]);
  });

  it("biten sprintte geride, sprintin son gününe göre", () => {
    const g = uretim([
      kart("1", "a", 3, "in progress", "2026-12-06"),
      kart("2", "b", 3, "in progress", "2026-12-01"),
    ]);
    g.ekipSprintleri = [
      { ekip: "a", sprintId: 3 },
      { ekip: "b", sprintId: 3 },
    ];
    const o = tamam(ozet(S3, [], { uretim: g }));
    // Son gün teslimi olan kart sprint bitişinde gecikmiş değil.
    expect(o.gerideEkipler).toEqual(["Beta"]);
  });

  it("geride ekip yoksa metin", () => {
    const b = sprintOzetiBolumleri(tamam(ozet(S4)));
    expect(
      b.find((x) => x.baslik === "Geride kalan ekipler")?.satirlar,
    ).toEqual([["Geride kalan ekipler", GERIDE_EKIP_YOK]]);
  });

  it("plan değişikliği sayıları; kayıt yoksa Veri yok", () => {
    const bul = (o: SprintOzeti) =>
      sprintOzetiBolumleri(tamam(o)).find(
        (x) => x.baslik === "Plan değişikliği",
      )?.satirlar;
    expect(
      bul(ozet(S4, [], { planDegisikligi: { eklenen: 3, cikarilan: 1 } })),
    ).toEqual([
      ["Plana eklenen iş", "3"],
      ["Plandan çıkarılan iş", "1"],
    ]);
    expect(bul(ozet(S4))).toEqual([["Plan değişikliği", VERI_YOK]]);
  });

  it("devam oranı yüzde olarak; okunamadıysa Veri yok", () => {
    const bul = (o: SprintOzeti) =>
      sprintOzetiBolumleri(tamam(o)).find((x) => x.baslik === "Devam")
        ?.satirlar;
    expect(bul(ozet(S4, [], { devamOrani: 75 }))).toEqual([
      ["Devam oranı", "%75,0"],
    ]);
    expect(bul(ozet(S4))).toEqual([["Devam oranı", VERI_YOK]]);
  });
});

describe("uyarılar", () => {
  it("sprint tarihleri içinde ilk görülenler; karar alındı / alınmadı", () => {
    expect(
      sprintUyarilari(
        [
          uyari("1", "2026-12-07T08:00:00Z", "decided"),
          uyari("2", "2026-12-20T20:00:00Z", "pending"), // 20 Ara 23:00 TR
          uyari("3", "2026-12-20T21:30:00Z", "pending"), // 21 Ara TR: dışarıda
          uyari("4", "2026-12-06T20:59:00Z", "pending"), // 6 Ara TR: dışarıda
        ],
        S4,
      ),
    ).toEqual({ toplam: 2, kararAlindi: 1, kararAlinmadi: 1 });
  });

  it("uyarı yoksa metin; okunamadıysa Veri yok; metin ve kişi adı yok", () => {
    const bul = (o: SprintOzeti) =>
      sprintOzetiBolumleri(tamam(o)).find((x) => x.baslik === "Uyarılar")
        ?.satirlar;
    expect(bul(ozet(S4))).toEqual([["Uyarılar", SPRINTTE_UYARI_YOK]]);
    expect(bul(ozet(S4, [], { uyarilar: null }))).toEqual([
      ["Uyarılar", VERI_YOK],
    ]);
    const dolu = bul(
      ozet(S4, [], {
        uyarilar: [uyari("1", "2026-12-08T08:00:00Z", "pending")],
      }),
    );
    expect(dolu).toEqual([
      ["Uyarı", "1"],
      ["Karar alındı", "0"],
      ["Karar alınmadı", "1"],
    ]);
    expect(JSON.stringify(dolu)).not.toContain("Açıklama");
  });
});

describe("sprintDevamOrani", () => {
  const uyelikler = [
    {
      squad_id: 1,
      user_id: "k1",
      member_role: "participant",
      joined_on: "2026-11-01",
      left_on: null,
    },
    {
      squad_id: 1,
      user_id: "k2",
      member_role: "participant",
      joined_on: "2026-11-01",
      left_on: null,
    },
    {
      squad_id: 1,
      user_id: "m1",
      member_role: "mentor",
      joined_on: "2026-11-01",
      left_on: null,
    },
  ];
  const devam = {
    bugun: "2026-12-17",
    etkinlikler: [
      { id: "e1", gun: "2026-12-01", senkronBasarili: true }, // S3
      { id: "e2", gun: "2026-12-08", senkronBasarili: true }, // S4
      { id: "e3", gun: "2026-12-15", senkronBasarili: true }, // S4
    ],
    kayitlar: [
      { katilimciId: "k1", etkinlikId: "e1", durum: "absent" as const },
      { katilimciId: "k2", etkinlikId: "e1", durum: "absent" as const },
      { katilimciId: "k1", etkinlikId: "e2", durum: "attended" as const },
      { katilimciId: "k2", etkinlikId: "e2", durum: "online" as const },
      { katilimciId: "k1", etkinlikId: "e3", durum: "attended" as const },
      { katilimciId: "k2", etkinlikId: "e3", durum: "absent" as const },
      { katilimciId: "m1", etkinlikId: "e3", durum: "absent" as const },
    ],
  };

  it("yalnızca sprint tarihlerindeki etkinlikler; mentor sayılmaz", () => {
    // S4: e2 (2/2) + e3 (1/2) = 3/4; e1 sprint dışında.
    expect(sprintDevamOrani(uyelikler, devam, S4)).toBe(75);
    expect(sprintDevamOrani(uyelikler, devam, S3)).toBe(0);
  });

  it("sprintte etkinlik yoksa null", () => {
    expect(sprintDevamOrani(uyelikler, devam, S5)).toBeNull();
  });

  it("ekip ekip oran; program oranı ekiplerin toplamından", () => {
    const iki = [
      ...uyelikler,
      {
        squad_id: 2,
        user_id: "k3",
        member_role: "participant",
        joined_on: "2026-11-01",
        left_on: null,
      },
    ];
    const g = {
      ...devam,
      kayitlar: [
        ...devam.kayitlar,
        { katilimciId: "k3", etkinlikId: "e2", durum: "absent" as const },
        { katilimciId: "k3", etkinlikId: "e3", durum: "absent" as const },
      ],
    };
    const sonuc = sprintEkipDevamlari(iki, g, S4);
    expect(sonuc.ekipler.get(1)).toBe(75);
    expect(sonuc.ekipler.get(2)).toBe(0);
    // 3 / 6
    expect(sonuc.program).toBe(50);
  });
});
