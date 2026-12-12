import { describe, expect, it, vi } from "vitest";

import {
  GELISIM_OKUMA_HATASI,
  gelisimHucresi,
  gelisimOku,
  gelisimOrtalamalari,
  satirlariDogrula,
  VERI_YOK,
  type GelisimOkumaBagimliliklari,
  type GelisimSatiri,
} from "@/lib/gelisim-sutunu";

const DONEM_A = "11111111-1111-4111-8111-111111111111";
const DONEM_B = "22222222-2222-4222-8222-222222222222";
const DONEM_C = "33333333-3333-4333-8333-333333333333";

function satir(ek: Partial<Record<string, unknown>> = {}) {
  return {
    period_id: DONEM_A,
    sprint_id: 4,
    team_id: 10,
    result_status: "published",
    published_at: "2026-12-10T09:00:00Z",
    sprint_average_score: 3.75,
    ...ek,
  };
}

function dogrulanmis(...hamlar: unknown[]): GelisimSatiri[] {
  const { satirlar, hatalar } = satirlariDogrula(hamlar);
  expect(hatalar).toEqual([]);
  return satirlar;
}

describe("satır doğrulama", () => {
  it("geçerli satır okunur; numeric ve bigint metin olarak da gelebilir", () => {
    const [s] = dogrulanmis(
      satir({ sprint_id: "4", team_id: "10", sprint_average_score: "3.5" }),
    );
    expect(s).toMatchObject({
      sprint_id: 4,
      team_id: 10,
      sprint_average_score: 3.5,
    });
  });

  it("boş ortalama hata değildir (geçerli puan yok)", () => {
    const [s] = dogrulanmis(satir({ sprint_average_score: null }));
    expect(s.sprint_average_score).toBeUndefined();
  });

  it("biçimi hatalı satır E02 ile rapora girer, diğerleri okunur", () => {
    const { satirlar, hatalar } = satirlariDogrula([
      satir({ sprint_average_score: "yüksek" }),
      satir({ team_id: 11 }),
    ]);
    expect(satirlar).toHaveLength(1);
    expect(satirlar[0].team_id).toBe(11);
    expect(hatalar).toEqual([
      expect.objectContaining({
        sira: 1,
        alan: "sprint_average_score",
        kod: "E02",
      }),
    ]);
  });

  it("ekibi olmayan satır E01 ile rapora girer", () => {
    const { satirlar, hatalar } = satirlariDogrula([satir({ team_id: null })]);
    expect(satirlar).toEqual([]);
    expect(hatalar).toEqual([
      expect.objectContaining({ sira: 1, alan: "team_id", kod: "E01" }),
    ]);
  });
});

describe("ekip ortalamaları", () => {
  it("seçili sprintte her ekibin ortalaması 360'ın verdiğiyle birebir aynı", () => {
    const o = gelisimOrtalamalari(
      dogrulanmis(
        satir({ team_id: 10, sprint_average_score: 3.666666666666667 }),
        satir({ period_id: DONEM_B, team_id: 11, sprint_average_score: 4 }),
      ),
      4,
    );
    expect(o.get(10)).toBe(3.666666666666667);
    expect(o.get(11)).toBe(4);
  });

  it("başka sprintin dönemi alınmaz", () => {
    const o = gelisimOrtalamalari(dogrulanmis(satir({ sprint_id: 3 })), 4);
    expect(o.has(10)).toBe(false);
  });

  it("yayımlanmamış (onaylı) dönem alınmaz", () => {
    const o = gelisimOrtalamalari(
      dogrulanmis(satir({ result_status: "approved", published_at: null })),
      4,
    );
    expect(o.has(10)).toBe(false);
  });

  it("sprinti olmayan (aktarılan eski) dönem eşlenmez", () => {
    const o = gelisimOrtalamalari(dogrulanmis(satir({ sprint_id: null })), 4);
    expect(o.size).toBe(0);
  });

  it("aynı sprint ve ekipte birden çok dönem varsa en son yayımlanan alınır", () => {
    const o = gelisimOrtalamalari(
      dogrulanmis(
        satir({
          period_id: DONEM_A,
          published_at: "2026-12-10T09:00:00Z",
          sprint_average_score: 3,
        }),
        satir({
          period_id: DONEM_B,
          published_at: "2026-12-11T09:00:00Z",
          sprint_average_score: 4,
        }),
        satir({
          period_id: DONEM_C,
          published_at: "2026-12-09T09:00:00Z",
          sprint_average_score: 2,
        }),
      ),
      4,
    );
    expect(o.get(10)).toBe(4);
  });

  it("seçili sprint yoksa hiçbir ekip eşlenmez", () => {
    expect(gelisimOrtalamalari(dogrulanmis(satir()), null).size).toBe(0);
  });
});

describe("hücre metni", () => {
  it("ortalama tr-TR biçiminde, yuvarlanmadan yazılır", () => {
    const o = new Map([[10, 3.75]]);
    expect(gelisimHucresi(o, 10)).toBe("3,75");
  });

  it("geçerli puan yoksa (boş ortalama) Veri yok", () => {
    expect(gelisimHucresi(new Map([[10, null]]), 10)).toBe(VERI_YOK);
  });

  it("ekibin yayımlanmış dönemi yoksa (aktif sprint ya da yayından kaldırıldı) Veri yok", () => {
    expect(gelisimHucresi(new Map(), 10)).toBe("Veri yok");
  });
});

describe("okuma sırası", () => {
  function bagimliliklar(
    ek: Partial<GelisimOkumaBagimliliklari> = {},
  ): GelisimOkumaBagimliliklari {
    return {
      izinVar: vi.fn().mockResolvedValue(true),
      oku: vi.fn().mockResolvedValue([satir()]),
      ...ek,
    };
  }

  it("izin yoksa görünüm okunmaz", async () => {
    const b = bagimliliklar({ izinVar: vi.fn().mockResolvedValue(false) });
    expect(await gelisimOku(b, 4)).toEqual({ durum: "yetkisiz" });
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("seçili sprint yoksa görünüme gidilmez", async () => {
    const b = bagimliliklar();
    const sonuc = await gelisimOku(b, null);
    expect(sonuc).toMatchObject({ durum: "tamam", hatalar: [] });
    expect(b.oku).not.toHaveBeenCalled();
  });

  it("seçili sprintin satırları okunur ve ortalamalar döner", async () => {
    const b = bagimliliklar();
    const sonuc = await gelisimOku(b, 4);
    expect(b.oku).toHaveBeenCalledWith(4);
    if (sonuc.durum !== "tamam") throw new Error(sonuc.durum);
    expect(sonuc.ortalamalar.get(10)).toBe(3.75);
  });

  it("görünüm yoksa gorunum_yok döner, ekran kırılmaz", async () => {
    const b = bagimliliklar({ oku: vi.fn().mockResolvedValue(null) });
    expect(await gelisimOku(b, 4)).toEqual({ durum: "gorunum_yok" });
  });

  it("okuma hatasında sabit mesaj döner", async () => {
    const b = bagimliliklar({ oku: vi.fn().mockRejectedValue(new Error("x")) });
    expect(await gelisimOku(b, 4)).toEqual({
      durum: "hata",
      mesaj: GELISIM_OKUMA_HATASI,
    });
  });
});
