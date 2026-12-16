import { describe, expect, it } from "vitest";

import { ekipEtkinlikDevami, type EtkinlikDevamGirdisi } from "@/lib/devam";
import { ekipKatilimcilari, type EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import { planiEpicKartlarinaSuz } from "@/lib/plan-epicleri";
import { projeyeGorePlanGerceklesmesi } from "@/lib/plan-gerceklesme";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";

import {
  katilimKarti,
  programDevami,
  URETIM_METINLERI,
  KATILIM_METINLERI,
  uretimKarti,
  type KatilimOkumasi,
  type UretimOkumasi,
} from "./katilim-uretim";

// --- Katılım -----------------------------------------------------------------

const uye = (
  squad_id: number,
  user_id: string,
  ek: Partial<EkipUyeligi> = {},
): EkipUyeligi => ({
  squad_id,
  user_id,
  member_role: "participant",
  joined_on: "2026-11-19",
  left_on: null,
  ...ek,
});

const UYELIKLER: EkipUyeligi[] = [
  uye(1, "k1"),
  uye(1, "k2"),
  uye(1, "mentor-1", { member_role: "mentor" }),
  uye(1, "ayrilan", { left_on: "2026-12-01" }),
  uye(2, "k3"),
];

const DEVAM: EtkinlikDevamGirdisi = {
  bugun: "2026-12-16",
  etkinlikler: [
    { id: "e1", gun: "2026-12-01", senkronBasarili: true },
    { id: "e2", gun: "2026-12-08", senkronBasarili: true },
    // Gelecek etkinlik sayılmaz.
    { id: "e3", gun: "2026-12-20", senkronBasarili: true },
  ],
  kayitlar: [
    { katilimciId: "k1", etkinlikId: "e1", durum: "attended" },
    { katilimciId: "k1", etkinlikId: "e2", durum: "online" },
    { katilimciId: "k2", etkinlikId: "e1", durum: "excused" },
    { katilimciId: "k2", etkinlikId: "e2", durum: "absent" },
    { katilimciId: "k3", etkinlikId: "e1", durum: "attended" },
    { katilimciId: "k3", etkinlikId: "e2", durum: "attended" },
    // Mentor ve ayrılan üyenin kaydı ekip hesabına girmez.
    { katilimciId: "mentor-1", etkinlikId: "e1", durum: "absent" },
    { katilimciId: "ayrilan", etkinlikId: "e1", durum: "absent" },
  ],
};

const KATILIM: KatilimOkumasi = {
  durum: "tamam",
  // 3 numaralı ekibin katılımcısı yok: aktif ekip sayılmaz (T-35.1).
  squadlar: [{ id: 1 }, { id: 2 }, { id: 3 }],
  uyelikler: UYELIKLER,
  devam: DEVAM,
};

/** Katılım ekranının (T-20.1) ekip başına hesabı: ekipKatilimcilari + ekipEtkinlikDevami. */
function katilimEkranininEkipleri(squadIdleri: number[]) {
  const katilimcilar = ekipKatilimcilari(UYELIKLER, DEVAM.bugun);
  return squadIdleri.map((id) =>
    ekipEtkinlikDevami(
      (katilimcilar.get(id) ?? []).map((k) => ({ ...k, aktif: true })),
      DEVAM,
    ),
  );
}

describe("katilimKarti (E8-T02)", () => {
  it("program geneli devam: ekiplerin Katıldı ve payda toplamı, Katılım ekranının ekip hesabıyla aynı", () => {
    const ekipler = katilimEkranininEkipleri([1, 2, 3]);
    const katildi = ekipler.reduce((t, e) => t + e.katildi, 0);
    const payda = ekipler.reduce((t, e) => t + e.payda, 0);
    // Ekip 1: k1 2/2, k2 0/2 → 2/4; ekip 2: k3 2/2 → program 4/6.
    expect([katildi, payda]).toEqual([4, 6]);
    expect(programDevami([1, 2, 3], UYELIKLER, DEVAM)).toEqual({
      katildi: 4,
      payda: 6,
      oran: (4 / 6) * 100,
    });
    expect(katilimKarti(KATILIM)).toEqual({
      durum: "deger",
      devam: "%66,7",
      aktifEkip: "2",
    });
  });

  it("aktif ekip: bugün en az bir aktif katılımcısı olan ekip (T-35.1); yalnız mentoru ya da ayrılmış üyesi olan ekip sayılmaz", () => {
    const okuma: KatilimOkumasi = {
      ...KATILIM,
      squadlar: [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }, { id: 5 }],
      uyelikler: [
        ...UYELIKLER,
        uye(4, "mentor-4", { member_role: "mentor" }),
        uye(5, "ayrilan-5", { left_on: "2026-12-10" }),
      ],
    };
    expect(katilimKarti(okuma)).toEqual({
      durum: "deger",
      devam: "%66,7",
      aktifEkip: "2",
    });
  });

  it("ekip oranlarının ortalaması değil: kayıtlar üzerinden toplam", () => {
    // Ekip oranları %50 ve %100; ortalamaları %75 olurdu, program 4/6.
    const oranlar = katilimEkranininEkipleri([1, 2]).map((e) => e.oran);
    expect(oranlar).toEqual([50, 100]);
    expect(katilimKarti(KATILIM)).toMatchObject({ devam: "%66,7" });
  });

  it("Online katıldı, Mazeretli katılmadı sayılır", () => {
    const yalnizK1K2: KatilimOkumasi = { ...KATILIM, squadlar: [{ id: 1 }] };
    // k1: attended + online = 2 katıldı; k2: excused + absent = 0 katıldı.
    expect(katilimKarti(yalnizK1K2)).toEqual({
      durum: "deger",
      devam: "%50,0",
      aktifEkip: "1",
    });
  });

  it("aynı ekip iki kez gelirse bir kez sayılır", () => {
    expect(
      katilimKarti({ ...KATILIM, squadlar: [{ id: 1 }, { id: 1 }, { id: 2 }] }),
    ).toEqual({ durum: "deger", devam: "%66,7", aktifEkip: "2" });
  });

  it("devam verisi yoksa oran — , ekip sayısı yine görünür", () => {
    expect(
      katilimKarti({
        ...KATILIM,
        devam: { bugun: DEVAM.bugun, etkinlikler: [], kayitlar: [] },
      }),
    ).toEqual({ durum: "deger", devam: "—", aktifEkip: "2" });
  });

  it("okuma hatasında mesaj", () => {
    expect(katilimKarti({ durum: "hata" })).toEqual({
      durum: "mesaj",
      mesaj: KATILIM_METINLERI.hata,
    });
  });

  it("modelde kişi kimliği ya da adı yok", () => {
    const model = katilimKarti(KATILIM);
    expect(Object.keys(model).sort()).toEqual(["aktifEkip", "devam", "durum"]);
    const metin = JSON.stringify(model);
    for (const kimlik of ["k1", "k2", "k3", "mentor-1"]) {
      expect(metin).not.toContain(kimlik);
    }
  });
});

// --- Üretim ------------------------------------------------------------------

// planSatirlarindanKayit ile aynı biçim (plan özeti testindeki örnek).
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

const PLAN_6 = kayit([
  { id: "G-1", ekip: "gunluk", ilkTeslimTarihi: "2026-12-08" },
  { id: "G-2", ekip: "gunluk", ilkTeslimTarihi: "2026-12-09" },
  { id: "G-3", ekip: "gunluk", ilkTeslimTarihi: "2026-12-15" },
  { id: "M-1", ekip: "marketplace", ilkTeslimTarihi: "2026-12-10" },
  { id: "A-1", ekip: "gunluk", ilkTeslimTarihi: "2026-12-08" },
]);

const URETIM: UretimOkumasi = {
  durum: "tamam",
  bugun: "2026-12-10",
  programVar: true,
  planlar: [{ durum: "tamam", kayit: PLAN_6 }],
  // A-1'in epic etiketi yok: plana girmez (plan özetiyle aynı süzme).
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

describe("uretimKarti (E8-T02)", () => {
  it("tamamlanan / bugüne kadar planlanan, plan özetinin satır toplamlarıyla aynı", () => {
    // Plan özetinin (T-40.1) proje satırları: gunluk 2 planlanan / 1 tamamlanan,
    // marketplace 1 / 1 → toplam 3 / 2.
    const gorunum = planGorunumu(PLAN_6);
    if (gorunum.durum !== "var") throw new Error();
    const satirlar = projeyeGorePlanGerceklesmesi(
      planiEpicKartlarinaSuz(gorunum.kayit, URETIM.etiketler),
      URETIM.guncelDurumlar,
      "2026-12-10",
    );
    const planlanan = satirlar.reduce(
      (t, s) => t + s.kartlar.planlanan.length,
      0,
    );
    const tamamlanan = satirlar.reduce(
      (t, s) => t + s.kartlar.tamamlanan.length,
      0,
    );
    expect([planlanan, tamamlanan]).toEqual([3, 2]);
    expect(uretimKarti(URETIM)).toEqual({
      durum: "deger",
      deger: "%66,7 (2/3)",
      planlanan: 3,
      tamamlanan: 2,
    });
  });

  it("birden çok aktif sprint toplanır; kaydı olmayan sprint toplamı değiştirmez", () => {
    const plan7 = kayit([
      { id: "G-1", ekip: "gunluk", ilkTeslimTarihi: "2026-12-09" },
    ]);
    expect(
      uretimKarti({
        ...URETIM,
        planlar: [
          { durum: "tamam", kayit: PLAN_6 },
          { durum: "tamam", kayit: plan7 },
          { durum: "tamam", kayit: null },
        ],
      }),
    ).toMatchObject({ deger: "%75 (3/4)", planlanan: 4, tamamlanan: 3 });
  });

  it("bugüne kadar planlanan iş yoksa 'Teslim hedefi yok'", () => {
    expect(uretimKarti({ ...URETIM, bugun: "2026-12-07" })).toEqual({
      durum: "mesaj",
      mesaj: URETIM_METINLERI.hedefYok,
    });
    expect(
      uretimKarti({ ...URETIM, planlar: [{ durum: "tamam", kayit: null }] }),
    ).toEqual({ durum: "mesaj", mesaj: URETIM_METINLERI.hedefYok });
  });

  it("bir sprintin planı okunamazsa oran gösterilmez", () => {
    for (const bozuk of [
      { durum: "hata", mesaj: "x" } as const,
      { durum: "tablo_yok" } as const,
      { durum: "tamam", kayit: { bozuk: true } } as const,
    ]) {
      expect(
        uretimKarti({
          ...URETIM,
          planlar: [{ durum: "tamam", kayit: PLAN_6 }, bozuk],
        }),
      ).toEqual({ durum: "mesaj", mesaj: URETIM_METINLERI.planOkunamadi });
    }
  });

  it("program ya da aktif sprint yoksa ve okuma hatasında mesaj", () => {
    expect(uretimKarti({ ...URETIM, programVar: false })).toEqual({
      durum: "mesaj",
      mesaj: URETIM_METINLERI.programYok,
    });
    expect(uretimKarti({ ...URETIM, planlar: [] })).toEqual({
      durum: "mesaj",
      mesaj: URETIM_METINLERI.sprintYok,
    });
    expect(uretimKarti({ durum: "hata" })).toEqual({
      durum: "mesaj",
      mesaj: URETIM_METINLERI.hata,
    });
  });

  it("modelde kart adı ya da kimliği yok", () => {
    const metin = JSON.stringify(uretimKarti(URETIM));
    for (const parca of ["G-1", "M-1", "US "]) {
      expect(metin).not.toContain(parca);
    }
  });
});
