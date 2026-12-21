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
  ekipDetayiBaglantisi,
  ekipSutunlari,
  katilimBaglantisi,
  katilimKaynaginiKur,
  uretimBaglantisi,
  VERI_YOK,
  type IlerlemeEkibi,
  type IlerlemeKaynaklari,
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

const EKIPLER: IlerlemeEkibi[] = [
  { id: 1, uygulama: "alfa", ad: "Alfa" },
  { id: 2, uygulama: "beta", ad: "Beta" },
  { id: 3, uygulama: null, ad: "Gama" },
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

function kaynaklar(ek: Partial<IlerlemeKaynaklari> = {}): IlerlemeKaynaklari {
  return {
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

/** Ekibin hücreleri (ada göre). */
function sutunlar(
  ad: string,
  sprint: Sprint,
  k: IlerlemeKaynaklari = kaynaklar(),
) {
  const ekip = EKIPLER.find((e) => e.ad === ad);
  if (!ekip) throw new Error(`${ad} yok`);
  return ekipSutunlari(k, ekip, sprint);
}

describe("ekipSutunlari · katılım (Epic 2'nin ekip kuralı)", () => {
  it("seçili sprintin etkinlikleriyle ekibin oranını verir", () => {
    // Alfa, sprint 2: a1 2/2, a2 1/2 (online katıldı sayılır) → 3/4.
    expect(sutunlar("Alfa", S2).katilim).toEqual({
      durum: "var",
      oran: 75,
      oranMetni: "%75,0",
    });
    // Beta: b1 1/2; ayrılmış b2 sayılmaz.
    expect(sutunlar("Beta", S2).katilim).toMatchObject({ oran: 50 });
  });

  it("başka sprintin etkinliği sayılmaz", () => {
    // Alfa, sprint 1: yalnızca e1 → a1 katıldı, a2 katılmadı.
    expect(sutunlar("Alfa", S1).katilim).toMatchObject({ oran: 50 });
  });

  it("programın dışındaki (seed) etkinlik ve mentor sayılmaz", () => {
    // e9 sprint 2'nin günlerinde ama seed iterasyonunda; a2'nin e9 devamsızlığı
    // girerse oran düşerdi. Mentor m1'in kaydı yok; girseydi payda büyürdü.
    expect(sutunlar("Alfa", S2).katilim).toMatchObject({ oran: 75 });
  });

  it("sprintte etkinliği olmayan ekibin oranı yok (—), Veri yok değil", () => {
    const s3: Sprint = {
      id: 13,
      programId: 1,
      ad: "Sprint 3",
      baslangic: "2026-12-17",
      bitis: "2026-12-30",
    };
    expect(sutunlar("Alfa", s3).katilim).toEqual({
      durum: "var",
      oran: null,
      oranMetni: "—",
    });
  });

  it("etkinliğe kaydı olmayan katılımcı Epic 2'deki gibi sayılır", () => {
    // Beta, sprint 1: b1'in e1 kaydı yok (senkron başarılı) → katılmadı.
    expect(sutunlar("Beta", S1).katilim).toMatchObject({ oran: 0 });
  });
});

describe("ekipSutunlari · üretim (Epic 3'ün ekip satırı)", () => {
  it("aktif sprintte iş sayıları ve durum ekip listesiyle aynı", () => {
    const epic3 = ekipListesi(URETIM, 1);
    for (const ad of ["Alfa", "Beta"]) {
      const beklenen = epic3.find((s) => s.ad === ad)!;
      expect(sutunlar(ad, S2).uretim).toEqual({
        durum: "var",
        isSayisi: beklenen.isSayisi,
        ekipDurumu: beklenen.durum,
        durumMetni: beklenen.durumMetni,
      });
    }
    expect(sutunlar("Alfa", S2).uretim).toMatchObject({
      isSayisi: { tamamlanan: 1, bekleyen: 1, toplam: 2 },
      durumMetni: "Geride",
    });
    expect(sutunlar("Beta", S2).uretim).toMatchObject({
      durumMetni: "Planında",
    });
  });

  it("aktif olmayan sprintte iş sayıları ekip listesiyle aynı, durum —", () => {
    const epic3 = ekipListesi(URETIM, 1, { tur: "sprint", sprint: S1 });
    const alfa = sutunlar("Alfa", S1);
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
    expect(sutunlar("Beta", S1).uretim).toMatchObject({
      isSayisi: { tamamlanan: 0, bekleyen: 0, toplam: 0 },
    });
  });

  it("uygulaması (app_id) olmayan ekipte üretim Veri yok, katılım çalışır", () => {
    const gama = sutunlar("Gama", S2);
    expect(gama.uretim).toEqual({ durum: "veri_yok", metin: VERI_YOK });
    expect(gama.katilim.durum).toBe("var");
  });
});

describe("ekipSutunlari · kaynak yoksa yalnızca o sütun Veri yok", () => {
  it("katılım kaynağı yoksa üretim çalışır", () => {
    const alfa = sutunlar("Alfa", S2, kaynaklar({ katilim: null }));
    expect(alfa.katilim).toEqual({ durum: "veri_yok", metin: "Veri yok" });
    expect(alfa.uretim.durum).toBe("var");
  });

  it("üretim kaynağı yoksa katılım çalışır", () => {
    const alfa = sutunlar("Alfa", S2, kaynaklar({ uretim: null }));
    expect(alfa.uretim).toEqual({ durum: "veri_yok", metin: "Veri yok" });
    expect(alfa.katilim).toMatchObject({ durum: "var", oran: 75 });
  });
});

describe("hücre bağlantıları", () => {
  it("katılım: katılımcı listesi, aynı ekip ve sprintin tarih aralığı", () => {
    expect(katilimBaglantisi({ ad: "Ekip Ç" }, S2)).toBe(
      "/katilim/katilimcilar?ekip=Ekip+%C3%87&baslangic=2026-12-03&bitis=2026-12-16",
    );
  });

  it("üretim: ekip listesi, aynı program, sprint ve ekip", () => {
    expect(uretimBaglantisi({ ad: "Alfa" }, S2)).toBe(
      "/program?program=1&sprint=12&ekip=Alfa",
    );
  });

  it("ekip: ekip detayı (E6-T04), aynı sprint", () => {
    expect(ekipDetayiBaglantisi({ id: 4 }, S2)).toBe(
      "/program/ilerleme/ekip/4?sprint=12",
    );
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
