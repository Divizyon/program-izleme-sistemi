import { describe, expect, it } from "vitest";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";

import {
  ekipDetayiAdresi,
  ekipUyeleriniOku,
  type EkipHamVerisi,
  type EkipUyeleriBagimliliklari,
} from "./ekip-uyeleri";
import type { AktarimLogu, Kisi } from "@/lib/degerlendirme-360/okuma";

// Kimlikler UUID (kimlik() doğrular). Adlar uydurmadır.
const DONEM = "00000000-0000-4000-8000-000000000001";
const ESKI_DONEM = "00000000-0000-4000-8000-000000000002";
const ALI = "10000000-0000-4000-8000-000000000001";
const ECE = "10000000-0000-4000-8000-000000000002";
const CAN = "10000000-0000-4000-8000-000000000003";
const PASIF = "10000000-0000-4000-8000-000000000004";
const AKRAN = [
  "20000000-0000-4000-8000-000000000001",
  "20000000-0000-4000-8000-000000000002",
  "20000000-0000-4000-8000-000000000003",
];
const ILETISIM = "30000000-0000-4000-8000-000000000001";
const TAKIM = "30000000-0000-4000-8000-000000000002";

const OTURUM = { kullaniciId: "kullanici-1", rol: "direktor" as const };
const SABIT = new Date("2026-12-13T10:00:00Z");

function puanSatiri(ek: Record<string, unknown>) {
  return {
    period_id: DONEM,
    sprint_id: 7,
    team_id: 3,
    team_name: "Ekip A",
    result_status: "published",
    indicator: "score",
    source_updated_at: "2026-12-12T10:00:00Z",
    self_score: 4,
    teammate_score: 3.5,
    mentor_score: 4.25,
    program_team_score: null,
    overall_score: 3.9,
    ...ek,
  };
}

function seviyeAdi(competency_id: string, competency_name: string) {
  return {
    period_id: DONEM,
    sprint_id: 7,
    team_id: 3,
    team_name: "Ekip A",
    result_status: "published",
    participant_id: ALI,
    indicator: "level",
    competency_id,
    competency_name,
    source_updated_at: "2026-12-12T10:00:00Z",
  };
}

function tur(
  participant_id: string,
  competency_id: string,
  rater_type: string,
  level_label: string | null,
) {
  return {
    period_id: DONEM,
    participant_id,
    competency_id,
    rater_type,
    level_label,
  };
}

const akranlar = (ratee_id: string, sayi: number) =>
  AKRAN.slice(0, sayi).map((rater_id) => ({
    period_id: DONEM,
    rater_id,
    ratee_id,
    rater_type: "teammate",
  }));

const HAM: EkipHamVerisi = {
  sonuclar: [
    puanSatiri({ participant_id: ECE }),
    puanSatiri({ participant_id: ALI }),
    // Can'ı iki akran değerlendirdi: 360 akran ve genel puanı boş verir.
    puanSatiri({
      participant_id: CAN,
      teammate_score: null,
      overall_score: null,
      mentor_score: null,
    }),
    puanSatiri({ participant_id: PASIF }),
    seviyeAdi(ILETISIM, "İletişim"),
    seviyeAdi(TAKIM, "Takım çalışması"),
  ],
  turler: [
    tur(ALI, TAKIM, "self", "Gelişiyor"),
    tur(ALI, ILETISIM, "self", "Yetkin"),
    tur(ALI, ILETISIM, "teammate", "Gelişiyor"),
    tur(ALI, ILETISIM, "mentor", null),
    tur(CAN, ILETISIM, "self", "Yetkin"),
    // 360 akran seviyesini dolu verse de eşik altında boş gösterilir.
    tur(CAN, ILETISIM, "teammate", "Uzman"),
  ],
  iliskiler: [...akranlar(ALI, 3), ...akranlar(ECE, 3), ...akranlar(CAN, 2)],
};

const KISILER = new Map<string, Kisi>([
  [ALI, { ad: "Ali Yılmaz", aktif: true }],
  [ECE, { ad: "Ece Demir", aktif: true }],
  [CAN, { ad: "Can Kaya", aktif: true }],
  [PASIF, { ad: "Pasif Kişi", aktif: false }],
]);

function bagimliliklar(
  ham: EkipHamVerisi = HAM,
  ek: Partial<EkipUyeleriBagimliliklari> = {},
) {
  const kayitlar: ErisimKaydi[][] = [];
  const loglar: AktarimLogu[] = [];
  const okunan: [number, number][] = [];
  const deps: EkipUyeleriBagimliliklari = {
    izinler: async () => ({
      sonucOkur: true,
      kisiOkur: true,
      iliskiOkur: true,
    }),
    oku: async (sprintId, ekipId) => {
      okunan.push([sprintId, ekipId]);
      return ham;
    },
    kisiler: async () => KISILER,
    logYaz: async (log) => {
      loglar.push(log);
    },
    erisimDeposu: {
      ekleHepsi: async (k) => {
        kayitlar.push([...k]);
      },
    },
    ...ek,
  };
  return { deps, kayitlar, loglar, okunan };
}

const oku = (
  deps: EkipUyeleriBagimliliklari,
  oturum = OTURUM as typeof OTURUM | null,
) =>
  ekipUyeleriniOku({
    ...deps,
    oturum,
    sprintId: 7,
    ekipId: 3,
    simdi: () => SABIT,
  });

describe("ekipUyeleriniOku · E6-T04", () => {
  it("üyeler adıyla, rol puanları ve genel dönem puanıyla listelenir", async () => {
    const { deps, okunan } = bagimliliklar();
    const sonuc = await oku(deps);
    expect(okunan).toEqual([[7, 3]]);
    expect(sonuc.durum).toBe(200);
    if (sonuc.durum !== 200) return;
    expect(sonuc.veri.donemVar).toBe(true);
    expect(sonuc.veri.uyeler.map((u) => u.ad)).toEqual([
      "Ali Yılmaz",
      "Can Kaya",
      "Ece Demir",
    ]);
    expect(sonuc.veri.uyeler[0]?.puanlar).toEqual({
      self_score: 4,
      teammate_score: 3.5,
      mentor_score: 4.25,
      program_team_score: null,
      overall_score: 3.9,
    });
  });

  it("puanı olmayan rol için alan boş", async () => {
    const { deps } = bagimliliklar();
    const sonuc = await oku(deps);
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    const can = sonuc.veri.uyeler.find((u) => u.ad === "Can Kaya");
    expect(can?.puanlar.mentor_score).toBeNull();
    expect(can?.puanlar.program_team_score).toBeNull();
  });

  it("üçten az akranı olan üyede akran ve genel puan boş, diğerleri görünür", async () => {
    // 360 eşik altında akran puanını dolu verse de genel ve akran boş kalır.
    const { deps } = bagimliliklar({
      ...HAM,
      sonuclar: HAM.sonuclar.map((s) =>
        (s as { participant_id?: string }).participant_id === CAN &&
        (s as { indicator: string }).indicator === "score"
          ? puanSatiri({
              participant_id: CAN,
              teammate_score: null,
              overall_score: 4.1,
            })
          : s,
      ),
    });
    const sonuc = await oku(deps);
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    const can = sonuc.veri.uyeler.find((u) => u.ad === "Can Kaya");
    expect(can?.akranEsigiAltinda).toBe(true);
    expect(can?.puanlar.teammate_score).toBeNull();
    expect(can?.puanlar.overall_score).toBeNull();
    expect(can?.puanlar.self_score).toBe(4);
  });

  it("rol seviyesi 360'ın verdiği gibi; akran eşiği altında akran seviyesi boş", async () => {
    const { deps } = bagimliliklar();
    const sonuc = await oku(deps);
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    const [ali, can] = sonuc.veri.uyeler;
    expect(ali?.yetkinlikler).toEqual([
      {
        yetkinlikId: ILETISIM,
        yetkinlik: "İletişim",
        seviyeler: { self: "Yetkin", teammate: "Gelişiyor", mentor: null },
      },
      {
        yetkinlikId: TAKIM,
        yetkinlik: "Takım çalışması",
        seviyeler: { self: "Gelişiyor", teammate: null, mentor: null },
      },
    ]);
    expect(can?.yetkinlikler[0]?.seviyeler).toEqual({
      self: "Yetkin",
      teammate: null,
      mentor: null,
    });
  });

  it("kimin kime puan verdiği veride yok", async () => {
    const { deps } = bagimliliklar();
    const sonuc = await oku(deps);
    const metin = JSON.stringify(sonuc);
    for (const degerlendiren of AKRAN)
      expect(metin).not.toContain(degerlendiren);
  });

  it("pasif ya da listede olmayan kişi gösterilmez, sayısı söylenir", async () => {
    const { deps } = bagimliliklar();
    const sonuc = await oku(deps);
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.veri.uyeler.some((u) => u.ad === "Pasif Kişi")).toBe(false);
    expect(sonuc.veri.gosterilmeyen).toBe(1);
  });

  it("yayımlanmış dönem yoksa üye yok ve dönem yok denir", async () => {
    const { deps, kayitlar } = bagimliliklar({
      sonuclar: [],
      turler: [],
      iliskiler: [],
    });
    const sonuc = await oku(deps);
    expect(sonuc).toEqual({
      durum: 200,
      veri: { donemVar: false, uyeler: [], gosterilmeyen: 0 },
    });
    expect(kayitlar).toEqual([]);
  });

  it("onaylanmış ama yayımlanmamış satır gösterilmez", async () => {
    const { deps } = bagimliliklar({
      ...HAM,
      sonuclar: [
        puanSatiri({ participant_id: ALI, result_status: "approved" }),
      ],
    });
    const sonuc = await oku(deps);
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.veri.donemVar).toBe(false);
  });

  it("aynı sprint ve ekipte iki dönem varsa en son güncellenen gösterilir", async () => {
    const { deps } = bagimliliklar({
      ...HAM,
      sonuclar: [
        puanSatiri({ participant_id: ALI }),
        puanSatiri({
          period_id: ESKI_DONEM,
          participant_id: ECE,
          source_updated_at: "2026-11-01T10:00:00Z",
        }),
      ],
    });
    const sonuc = await oku(deps);
    if (sonuc.durum !== 200) throw new Error("200 bekleniyordu");
    expect(sonuc.veri.uyeler.map((u) => u.ad)).toEqual(["Ali Yılmaz"]);
  });

  it("gösterilen her üye için erişim kaydı yazılır (360° ekran değeriyle)", async () => {
    const { deps, kayitlar, loglar } = bagimliliklar();
    await oku(deps);
    expect(kayitlar).toHaveLength(1);
    expect(kayitlar[0]?.map((k) => k.katilimciId).sort()).toEqual(
      [ALI, CAN, ECE].sort(),
    );
    expect(kayitlar[0]?.every((k) => k.ekran === "degerlendirme_360")).toBe(
      true,
    );
    expect(loglar.at(-1)?.sonuc).toBe("success");
  });

  it("erişim kaydı yazılamazsa veri gösterilmez (503)", async () => {
    const { deps } = bagimliliklar(HAM, {
      erisimDeposu: {
        ekleHepsi: async () => {
          throw new Error("yazılamadı");
        },
      },
    });
    expect(await oku(deps)).toEqual({ durum: 503 });
  });

  it("Direktörlük dışı rol ve oturumsuz istek okumadan önce durur", async () => {
    const { deps, okunan } = bagimliliklar();
    expect(await oku(deps, null)).toEqual({ durum: 401 });
    expect(
      await oku(deps, {
        kullaniciId: "k",
        rol: null,
      } as unknown as typeof OTURUM),
    ).toEqual({ durum: 403 });
    expect(okunan).toEqual([]);
  });

  it("kişi düzeyi 360 izni yoksa 403", async () => {
    const { deps, okunan } = bagimliliklar(HAM, {
      izinler: async () => ({
        sonucOkur: true,
        kisiOkur: false,
        iliskiOkur: false,
      }),
    });
    expect(await oku(deps)).toEqual({ durum: 403 });
    expect(okunan).toEqual([]);
  });

  it("görünüm okunamazsa 502 ve başarısız log", async () => {
    const { deps, loglar } = bagimliliklar(HAM, {
      oku: async () => {
        throw new Error("bağlantı yok");
      },
    });
    expect(await oku(deps)).toEqual({ durum: 502 });
    expect(loglar[0]?.sonuc).toBe("failed");
  });

  it("biçimi hatalı satır atlanır, log kısmi olur, değer log'a yazılmaz", async () => {
    const { deps, loglar } = bagimliliklar({
      ...HAM,
      sonuclar: [
        ...HAM.sonuclar,
        puanSatiri({ participant_id: "kimlik-degil" }),
      ],
    });
    const sonuc = await oku(deps);
    expect(sonuc.durum).toBe(200);
    const log = loglar.at(-1);
    expect(log?.sonuc).toBe("partial");
    expect(log?.reddedilen).toBe(1);
    expect(JSON.stringify(log?.hatalar)).not.toContain("kimlik-degil");
  });
});

describe("ekipDetayiAdresi", () => {
  it("ekip kimliğini adrese yazar", () => {
    expect(ekipDetayiAdresi(12)).toBe("/program/ilerleme/ekip/12");
  });
});
