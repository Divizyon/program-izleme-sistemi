import { describe, expect, it } from "vitest";

import type { IlerlemeKaynaklari } from "@/lib/program-ilerlemesi";
import type { Sprint } from "@/lib/program-secimi";

import {
  EKIP_DIKKAT,
  EKIP_DIKKAT_BAGLANTISI,
  ekipDikkatDurumlari,
  ekipDikkatKurali,
  ekipDikkatNedenleri,
  okunamayanKaynak,
  type EkipDikkatGirdisi,
} from "./uyari-ekip-dikkat";

const SPRINT: Sprint = {
  id: 12,
  programId: 1,
  ad: "Sprint 2",
  baslangic: "2026-12-03",
  bitis: "2026-12-16",
};

const EKIPLER = [
  { id: 2, uygulama: "beta", ad: "Beta" },
  { id: 1, uygulama: "alfa", ad: "Alfa" },
];

// Katılım ve üretim kaynakları yok: saf kuralda o sütunların nedeni çıkmaz
// (ekrandaki gibi); gelişim nedeni ayrıca hesaplanır.
const KAYNAK_YOK: IlerlemeKaynaklari = { katilim: null, uretim: null };

function girdi(ek: Partial<EkipDikkatGirdisi> = {}): EkipDikkatGirdisi {
  return {
    ekipler: EKIPLER,
    sprint: SPRINT,
    kaynaklar: KAYNAK_YOK,
    kritikEsik: 60,
    gelisimSayimlari: null,
    ...ek,
  };
}

const KATILIM = { sutun: "katilim", metin: "Katılım: Kritik" } as const;
const URETIM = { sutun: "uretim", metin: "Üretim: Geride" } as const;
const GELISIM = {
  sutun: "gelisim",
  metin: "Gelişim: 2 yetkinlikte ilerleme yok",
} as const;

describe("ekipDikkatDurumlari · E6-T12", () => {
  it("nedeni olan ekipte uyarı açılır; değer neden sayısı, açıklamada nedenler, eşik boş", () => {
    const d = ekipDikkatDurumlari(new Map([[1, [KATILIM, URETIM]]]));
    expect(d).toEqual([
      {
        tur: EKIP_DIKKAT,
        konu: { tur: "ekip", id: "1" },
        ekipRef: "1",
        aciklama: "Katılım: Kritik, Üretim: Geride",
        deger: 2,
        esik: null,
        baglanti: EKIP_DIKKAT_BAGLANTISI,
      },
    ]);
  });

  it("üç neden: değer 3", () => {
    const [d] = ekipDikkatDurumlari(new Map([[5, [KATILIM, URETIM, GELISIM]]]));
    expect(d.deger).toBe(3);
    expect(d.aciklama).toBe(
      "Katılım: Kritik, Üretim: Geride, Gelişim: 2 yetkinlikte ilerleme yok",
    );
  });

  it("nedeni olmayan ekipte uyarı yok; ekipler kimliğe göre sıralı", () => {
    const d = ekipDikkatDurumlari(
      new Map([
        [3, [URETIM]],
        [2, []],
        [1, [GELISIM]],
      ]),
    );
    expect(d.map((x) => x.konu.id)).toEqual(["1", "3"]);
  });

  it("uyarıda ekip adı yok; yalnız ekip kimliği", () => {
    const [d] = ekipDikkatDurumlari(new Map([[1, [KATILIM]]]));
    expect(JSON.stringify(d)).not.toContain("Alfa");
  });
});

describe("ekipDikkatNedenleri · ekranın dikkat kuralı", () => {
  it("kaynağı okunamayan sütunun nedeni çıkmaz", () => {
    const n = ekipDikkatNedenleri(girdi());
    expect([...n.values()].every((l) => l.length === 0)).toBe(true);
  });

  it("gelişim işareti olan ekip nedenini alır; işareti olmayan almaz", () => {
    const n = ekipDikkatNedenleri(
      girdi({
        gelisimSayimlari: new Map([[1, { ilerlemeYok: 2, geriledi: 1 }]]),
      }),
    );
    expect(n.get(1)).toEqual([
      {
        sutun: "gelisim",
        metin: "Gelişim: 1 yetkinlikte geriledi, 2 yetkinlikte ilerleme yok",
      },
    ]);
    expect(n.get(2)).toEqual([]);
  });
});

describe("ekipDikkatKurali", () => {
  it("aktif sprint yoksa (oku null) uyarı yok", async () => {
    const kural = ekipDikkatKurali({ oku: async () => null });
    expect(kural.tur).toBe("ekip_dikkat");
    await expect(kural.hesapla()).resolves.toEqual([]);
  });

  it("veri okunamazsa hata verir; Epic 7 türü hesaplanmadı sayar", async () => {
    const kural = ekipDikkatKurali({
      oku: async () => {
        throw new Error("okunamadı");
      },
    });
    await expect(kural.hesapla()).rejects.toThrow("okunamadı");
  });

  it("aktif sprintte nedeni olan ekip için uyarı döner", async () => {
    const kural = ekipDikkatKurali({
      oku: async () =>
        girdi({
          gelisimSayimlari: new Map([[2, { ilerlemeYok: 0, geriledi: 1 }]]),
        }),
    });
    await expect(kural.hesapla()).resolves.toMatchObject([
      {
        konu: { tur: "ekip", id: "2" },
        deger: 1,
        aciklama: "Gelişim: 1 yetkinlikte geriledi",
      },
    ]);
  });
});

describe("okunamayanKaynak · okuma hatasında açık uyarı kapanmaz (PO, 14 Aralık)", () => {
  // Yalnız null olup olmadıkları önemli.
  const TAM = { katilim: {}, uretim: {} } as unknown as IlerlemeKaynaklari;

  it("bütün kaynaklar okunduysa null", () => {
    expect(okunamayanKaynak(TAM, true)).toBeNull();
  });

  it("Günlük okunamadıysa Günlük", () => {
    expect(okunamayanKaynak({ ...TAM, katilim: null }, true)).toBe("Günlük");
  });

  it("ClickUp okunamadıysa ClickUp", () => {
    expect(okunamayanKaynak({ ...TAM, uretim: null }, true)).toBe("ClickUp");
  });

  it("360 okunamadıysa 360", () => {
    expect(okunamayanKaynak(TAM, false)).toBe("360");
  });
});
