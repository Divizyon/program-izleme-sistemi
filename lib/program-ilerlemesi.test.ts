import { describe, expect, it } from "vitest";

import type { EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import {
  ekipListesi,
  type EkipKarti,
  type EkipListesiGirdisi,
  type Sprint,
} from "@/lib/ekip-listesi";
import type { KatilimOkumaSonucu } from "@/lib/gunluk-katilim";

import {
  katilimKaynaginiKur,
  programIlerlemesi,
  programSprintleri,
  VERI_YOK,
  type ProgramIlerlemesiGirdisi,
} from "./program-ilerlemesi";

// Bugün 10 Aralık 2026. Program (iterasyon 1) 19 Kasım–18 Aralık; sprint 1
// 19 Kasım–2 Aralık, sprint 2 (aktif) 3–16 Aralık. Seed iterasyonu (9) aynı gün
// başlar, erken biter; zincire girmez.
const BUGUN = "2026-12-10";
const SIMDI = "2026-12-10T09:00:00Z";

const ITERASYONLAR = [
  { id: 1, name: "Program", starts_on: "2026-11-19", ends_on: "2026-12-18" },
  { id: 9, name: "Seed", starts_on: "2026-11-19", ends_on: "2026-11-25" },
];
const S1: Sprint = {
  id: 11,
  programId: 1,
  ad: "Sprint 1",
  baslangic: "2026-11-19",
  bitis: "2026-12-02",
};
const S2: Sprint = {
  id: 12,
  programId: 1,
  ad: "Sprint 2",
  baslangic: "2026-12-03",
  bitis: "2026-12-16",
};

const EKIPLER = [
  { id: 2, appId: "beta", ad: "Beta" },
  { id: 1, appId: "alfa", ad: "Alfa" },
  { id: 3, appId: null, ad: "Gama" },
];

function uyelik(
  squad_id: number,
  user_id: string,
  member_role = "uye",
  left_on: string | null = null,
): EkipUyeligi {
  return { squad_id, user_id, member_role, joined_on: "2026-11-19", left_on };
}

const UYELIKLER = [
  uyelik(1, "a1"),
  uyelik(1, "a2"),
  uyelik(1, "m1", "mentor"),
  uyelik(2, "b1"),
  uyelik(2, "b2", "uye", "2026-11-30"), // ayrılmış
];

function etkinlik(id: string, gun: string) {
  return {
    id,
    gun,
    senkronBasarili: true,
    baslik: null,
    tur: null,
    baslangic: `${gun}T15:00:00Z`,
    bitis: null,
  };
}

const KATILIM: KatilimOkumaSonucu = {
  durum: "tamam",
  etkinlikler: [
    etkinlik("e1", "2026-11-26"), // sprint 1
    etkinlik("e2", "2026-12-05"), // sprint 2
    etkinlik("e3", "2026-12-09"), // sprint 2
    etkinlik("e9", "2026-12-08"), // programın dışında (seed)
  ],
  kayitlar: [
    { katilimciId: "a1", etkinlikId: "e1", durum: "attended" },
    { katilimciId: "a2", etkinlikId: "e1", durum: "absent" },
    { katilimciId: "a1", etkinlikId: "e2", durum: "attended" },
    { katilimciId: "a2", etkinlikId: "e2", durum: "online" },
    { katilimciId: "a1", etkinlikId: "e3", durum: "attended" },
    { katilimciId: "a2", etkinlikId: "e3", durum: "absent" },
    { katilimciId: "b1", etkinlikId: "e2", durum: "absent" },
    { katilimciId: "b1", etkinlikId: "e3", durum: "attended" },
    { katilimciId: "a2", etkinlikId: "e9", durum: "absent" },
  ],
  satirlar: [],
  hatalar: [],
  eslesmeyenSayisi: 0,
};

const OLAYLAR = [
  { id: "e1", iteration_id: 1 },
  { id: "e2", iteration_id: 1 },
  { id: "e3", iteration_id: 1 },
  { id: "e9", iteration_id: 9 },
];

function kart(
  id: string,
  ekip: string,
  sprintId: number,
  durum: string,
  hedefTarih: string | null,
  tur: EkipKarti["tur"] = "us",
): EkipKarti {
  return { id, tur, durum, hedefTarih, ekip, sprintId };
}

const URETIM: EkipListesiGirdisi = {
  programlar: [
    { id: 1, ad: "Program", baslangic: "2026-11-19", bitis: "2026-12-18" },
  ],
  ekipler: [
    { anahtar: "alfa", ad: "Alfa" },
    { anahtar: "beta", ad: "Beta" },
  ],
  sprintler: [S1, S2],
  ekipSprintleri: [
    { ekip: "alfa", sprintId: 11 },
    { ekip: "alfa", sprintId: 12 },
    { ekip: "beta", sprintId: 12 },
  ],
  kartlar: [
    kart("k1", "alfa", 11, "closed", "2026-11-28"),
    kart("k2", "alfa", 11, "closed", "2026-12-01"),
    kart("k3", "alfa", 12, "closed", "2026-12-05"),
    kart("k4", "alfa", 12, "in progress", "2026-12-08"), // gecikmiş
    kart("k5", "alfa", 12, "open", "2026-12-15", "alt_gorev"),
    kart("k6", "beta", 12, "in progress", "2026-12-15"),
  ],
  bugun: BUGUN,
  simdi: SIMDI,
};

function girdi(
  ek: Partial<ProgramIlerlemesiGirdisi> = {},
): ProgramIlerlemesiGirdisi {
  return {
    ekipler: EKIPLER,
    katilim: katilimKaynaginiKur(
      KATILIM,
      UYELIKLER,
      ITERASYONLAR,
      OLAYLAR,
      BUGUN,
    ),
    uretim: URETIM,
    ...ek,
  };
}

function satiri(satirlar: ReturnType<typeof programIlerlemesi>, ad: string) {
  const satir = satirlar.find((s) => s.ad === ad);
  if (!satir) throw new Error(`${ad} yok`);
  return satir;
}

describe("programIlerlemesi · katılım (Epic 2'nin ekip kuralı)", () => {
  it("seçili sprintin etkinlikleriyle ekibin oranını verir", () => {
    const satirlar = programIlerlemesi(girdi(), S2);
    // Alfa, sprint 2: a1 2/2, a2 1/2 (online katıldı sayılır) → 3/4.
    expect(satiri(satirlar, "Alfa").katilim).toEqual({
      durum: "var",
      oran: 75,
      oranMetni: "%75,0",
    });
    // Beta: b1 1/2; ayrılmış b2 sayılmaz.
    expect(satiri(satirlar, "Beta").katilim).toMatchObject({ oran: 50 });
  });

  it("başka sprintin etkinliği sayılmaz", () => {
    // Alfa, sprint 1: yalnızca e1 → a1 katıldı, a2 katılmadı.
    expect(
      satiri(programIlerlemesi(girdi(), S1), "Alfa").katilim,
    ).toMatchObject({ oran: 50 });
  });

  it("programın dışındaki (seed) etkinlik ve mentor sayılmaz", () => {
    // e9 sprint 2'nin günlerinde ama seed iterasyonunda; a2'nin e9 devamsızlığı
    // girerse oran düşerdi. Mentor m1'in kaydı yok; girseydi payda büyürdü.
    expect(
      satiri(programIlerlemesi(girdi(), S2), "Alfa").katilim,
    ).toMatchObject({ oran: 75 });
  });

  it("sprintte etkinliği olmayan ekibin oranı yok (—), Veri yok değil", () => {
    const s3: Sprint = {
      id: 13,
      programId: 1,
      ad: "Sprint 3",
      baslangic: "2026-12-17",
      bitis: "2026-12-30",
    };
    expect(satiri(programIlerlemesi(girdi(), s3), "Alfa").katilim).toEqual({
      durum: "var",
      oran: null,
      oranMetni: "—",
    });
  });

  it("etkinliğe kaydı olmayan katılımcı Epic 2'deki gibi sayılır", () => {
    // Beta, sprint 1: b1'in e1 kaydı yok (senkron başarılı) → katılmadı.
    expect(
      satiri(programIlerlemesi(girdi(), S1), "Beta").katilim,
    ).toMatchObject({ oran: 0 });
  });
});

describe("programIlerlemesi · üretim (Epic 3'ün ekip satırı)", () => {
  it("aktif sprintte iş sayıları ve durum ekip listesiyle aynı", () => {
    const epic3 = ekipListesi(URETIM, 1);
    const satirlar = programIlerlemesi(girdi(), S2);
    for (const ad of ["Alfa", "Beta"]) {
      const beklenen = epic3.find((s) => s.ad === ad)!;
      expect(satiri(satirlar, ad).uretim).toEqual({
        durum: "var",
        isSayisi: beklenen.isSayisi,
        ekipDurumu: beklenen.durum,
        durumMetni: beklenen.durumMetni,
      });
    }
    expect(satiri(satirlar, "Alfa").uretim).toMatchObject({
      isSayisi: { tamamlanan: 1, bekleyen: 1, toplam: 2 },
      durumMetni: "Geride",
    });
    expect(satiri(satirlar, "Beta").uretim).toMatchObject({
      durumMetni: "Planında",
    });
  });

  it("aktif olmayan sprintte iş sayıları ekip listesiyle aynı, durum —", () => {
    const epic3 = ekipListesi(URETIM, 1, { tur: "sprint", sprint: S1 });
    const alfa = satiri(programIlerlemesi(girdi(), S1), "Alfa");
    expect(alfa.uretim).toEqual({
      durum: "var",
      isSayisi: epic3.find((s) => s.ad === "Alfa")!.isSayisi,
      ekipDurumu: null,
      durumMetni: "—",
    });
    expect(alfa.uretim).toMatchObject({
      isSayisi: { tamamlanan: 2, bekleyen: 0, toplam: 2 },
    });
  });

  it("sprintte kartı olmayan ekip 0 / 0 / 0", () => {
    expect(satiri(programIlerlemesi(girdi(), S1), "Beta").uretim).toMatchObject(
      { isSayisi: { tamamlanan: 0, bekleyen: 0, toplam: 0 } },
    );
  });

  it("uygulaması (app_id) olmayan ekipte üretim Veri yok, katılım çalışır", () => {
    const gama = satiri(programIlerlemesi(girdi(), S2), "Gama");
    expect(gama.uretim).toEqual({ durum: "veri_yok", metin: VERI_YOK });
    expect(gama.katilim.durum).toBe("var");
  });
});

describe("programIlerlemesi · kaynak yoksa yalnızca o sütun Veri yok", () => {
  it("katılım kaynağı yoksa üretim çalışır", () => {
    const alfa = satiri(
      programIlerlemesi(girdi({ katilim: null }), S2),
      "Alfa",
    );
    expect(alfa.katilim).toEqual({ durum: "veri_yok", metin: "Veri yok" });
    expect(alfa.uretim.durum).toBe("var");
  });

  it("üretim kaynağı yoksa katılım çalışır", () => {
    const alfa = satiri(programIlerlemesi(girdi({ uretim: null }), S2), "Alfa");
    expect(alfa.uretim).toEqual({ durum: "veri_yok", metin: "Veri yok" });
    expect(alfa.katilim).toMatchObject({ durum: "var", oran: 75 });
  });
});

describe("programIlerlemesi · satırlar", () => {
  it("ekip adına göre sıralı, her ekip bir kez, kişi verisi yok", () => {
    const satirlar = programIlerlemesi(
      girdi({ ekipler: [...EKIPLER, { id: 1, appId: "alfa", ad: "Alfa" }] }),
      S2,
    );
    expect(satirlar.map((s) => s.ad)).toEqual(["Alfa", "Beta", "Gama"]);
    expect(Object.keys(satirlar[0]).sort()).toEqual([
      "ad",
      "ekipId",
      "katilim",
      "uretim",
    ]);
  });
});

describe("katilimKaynaginiKur", () => {
  it.each(["gorunum_yok", "yetkisiz"] as const)(
    "Günlük okuması %s ise null (Veri yok)",
    (durum) => {
      expect(
        katilimKaynaginiKur({ durum }, UYELIKLER, ITERASYONLAR, OLAYLAR, BUGUN),
      ).toBeNull();
    },
  );

  it("Günlük okuması hata verdiyse null", () => {
    expect(
      katilimKaynaginiKur(
        { durum: "hata", mesaj: "okunamadı" },
        UYELIKLER,
        ITERASYONLAR,
        OLAYLAR,
        BUGUN,
      ),
    ).toBeNull();
  });

  it("etkinlikleri programla sınırlar, katılımcıları ekip özetinin kuralıyla kurar", () => {
    const kaynak = katilimKaynaginiKur(
      KATILIM,
      UYELIKLER,
      ITERASYONLAR,
      OLAYLAR,
      BUGUN,
    )!;
    expect(kaynak.devam.etkinlikler.map((e) => e.id)).toEqual([
      "e1",
      "e2",
      "e3",
    ]);
    expect(kaynak.katilimcilar.get(1)?.map((k) => k.id)).toEqual(["a1", "a2"]);
    expect(kaynak.katilimcilar.get(2)?.map((k) => k.id)).toEqual(["b1"]);
  });
});

describe("programSprintleri", () => {
  it("bugünkü programın sprintleri, başlangıca göre; seed iterasyonunun sprinti yok", () => {
    const sprintler = programSprintleri(
      ITERASYONLAR,
      [
        {
          id: 12,
          iteration_id: 1,
          name: "Sprint 2",
          starts_on: "2026-12-03",
          ends_on: "2026-12-16",
        },
        {
          id: 11,
          iteration_id: 1,
          name: "Sprint 1",
          starts_on: "2026-11-19",
          ends_on: "2026-12-02",
        },
        {
          id: 91,
          iteration_id: 9,
          name: "Seed",
          starts_on: "2026-11-19",
          ends_on: "2026-11-25",
        },
      ],
      BUGUN,
    );
    expect(sprintler).toEqual([S1, S2]);
  });

  it("program yoksa boş", () => {
    expect(programSprintleri([], [], BUGUN)).toEqual([]);
  });
});
