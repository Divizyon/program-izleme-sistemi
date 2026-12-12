import { describe, expect, it } from "vitest";

import {
  beklenenSonuc,
  envanterFarkiSemasi,
  type EnvanterFarkiSatiri,
  type EnvanterGirdisi,
  envanterVerisiniKur,
  seciliIterasyonlar,
  yonu,
} from "./envanter-ilerlemesi";

const K1 = "00000000-0000-4000-8000-000000000001";
const K2 = "00000000-0000-4000-8000-000000000002";
const K3 = "00000000-0000-4000-8000-000000000003";
const YABANCI = "00000000-0000-4000-8000-000000000009";

const satir = (
  kisi: string,
  yetkinlik: string,
  iterasyon: number | undefined,
  baslangic: number | undefined,
  bitis: number | undefined,
  fark: number | undefined,
  durum: { b?: string; e?: string } = {},
): EnvanterFarkiSatiri => ({
  participant_id: kisi,
  competency_id: yetkinlik,
  iteration_id: iterasyon,
  baseline_score: baslangic,
  end_score: bitis,
  inventory_gap: fark,
  baseline_result_status:
    baslangic === undefined ? undefined : (durum.b ?? "published"),
  end_result_status: bitis === undefined ? undefined : (durum.e ?? "published"),
});

const ADLAR: Record<string, string> = {
  [K1]: "Ali",
  [K2]: "Banu",
  [K3]: "Cem",
};
const EKIPLER: Record<string, string> = {
  [K1]: "Marketplace",
  [K2]: "Marketplace",
  [K3]: "Çırak",
};

function girdi(satirlar: EnvanterFarkiSatiri[] | null): EnvanterGirdisi {
  return {
    satirlar,
    iterasyonlar: [
      { id: 2, ad: "Proje 2", baslangic: "2026-12-01" },
      { id: 1, ad: "Proje 1", baslangic: "2026-11-01" },
    ],
    sprintIterasyonlari: [
      { sprintId: "10", iterasyonId: 1 },
      { sprintId: "20", iterasyonId: 2 },
    ],
    kisiAdi: (id) => ADLAR[id] ?? null,
    ekipAdi: (id) => EKIPLER[id] ?? null,
    yetkinlikAdi: (id) => ({ y1: "İletişim", y2: "Takım çalışması" })[id] ?? id,
  };
}

describe("envanterVerisiniKur · katılımcı (US-5.3.1)", () => {
  it("her yetkinlikte başlangıç, bitiş ve 360'ın farkı; fark yeniden hesaplanmaz", () => {
    const veri = envanterVerisiniKur(girdi([satir(K1, "y1", 1, 2, 3.5, 1.4)]));
    expect(veri.iterasyonlar[0].katilimcilar).toEqual([
      {
        kisiId: K1,
        ad: "Ali",
        ekip: "Marketplace",
        yetkinlik: "İletişim",
        baslangic: 2,
        bitis: 3.5,
        // 360'ın verdiği değer (3.5 − 2 = 1.5 değil): Program İzleme hesaplamaz.
        fark: 1.4,
        beklenen: null,
      },
    ]);
  });

  it("başlangıç ya da bitiş yoksa fark boş ve beklenen sonuç yazılı", () => {
    const veri = envanterVerisiniKur(
      girdi([
        satir(K1, "y1", 1, 2, undefined, undefined),
        satir(K2, "y1", 1, undefined, 3, undefined),
      ]),
    );
    expect(
      veri.iterasyonlar[0].katilimcilar.map((k) => [k.fark, k.beklenen]),
    ).toEqual([
      [null, "Bitiş envanteri bekleniyor"],
      [null, "Başlangıç envanteri bekleniyor"],
    ]);
  });

  it("yayımlanmamış envanter gösterilmez; fark da gösterilmez", () => {
    const veri = envanterVerisiniKur(
      girdi([satir(K1, "y1", 1, 2, 3, 1, { e: "approved" })]),
    );
    expect(veri.iterasyonlar[0].katilimcilar[0]).toMatchObject({
      baslangic: 2,
      bitis: null,
      fark: null,
      beklenen: "Bitiş envanteri bekleniyor",
    });
  });

  it("iterasyonu boş satır ve ortak listede olmayan kişi gösterilmez", () => {
    const veri = envanterVerisiniKur(
      girdi([
        satir(K1, "y1", undefined, 2, 3, 1),
        satir(YABANCI, "y1", 1, 2, 3, 1),
      ]),
    );
    expect(veri.iterasyonlar.flatMap((i) => i.katilimcilar)).toEqual([]);
  });

  it("aynı kişi ve yetkinlikte farkı olan satır seçilir", () => {
    const veri = envanterVerisiniKur(
      girdi([
        satir(K1, "y1", 1, undefined, 3, undefined),
        satir(K1, "y1", 1, 2, 3, 1),
      ]),
    );
    expect(veri.iterasyonlar[0].katilimcilar).toHaveLength(1);
    expect(veri.iterasyonlar[0].katilimcilar[0].fark).toBe(1);
  });
});

describe("envanterVerisiniKur · ekip ve program (US-5.3.2, 5.3.3)", () => {
  const veri = envanterVerisiniKur(
    girdi([
      satir(K1, "y1", 1, 2, 3, 1),
      satir(K2, "y1", 1, 3, 2.5, -0.5),
      satir(K3, "y1", 1, 2, 4, 2),
      // Farkı boş: sayıya ve ortalamaya girmez.
      satir(K3, "y2", 1, 2, undefined, undefined),
      satir(K1, "y2", 1, 3, 3, 0),
    ]),
  );
  const proje1 = veri.iterasyonlar[0];

  it("ekip ilerlemesi üyelerin farklarının ortalaması, katılımcı sayısıyla", () => {
    // Marketplace İletişim: (1 + −0,5) / 2 = 0,25 — elle hesap.
    expect(proje1.ekipler).toEqual([
      { ekip: "Çırak", yetkinlik: "İletişim", ortalama: 2, katilimciSayisi: 1 },
      {
        ekip: "Çırak",
        yetkinlik: "Takım çalışması",
        ortalama: null,
        katilimciSayisi: 0,
      },
      {
        ekip: "Marketplace",
        yetkinlik: "İletişim",
        ortalama: 0.25,
        katilimciSayisi: 2,
      },
      {
        ekip: "Marketplace",
        yetkinlik: "Takım çalışması",
        ortalama: 0,
        katilimciSayisi: 1,
      },
    ]);
  });

  it("program ilerlemesi bütün katılımcıların ortalaması ve yönü", () => {
    // İletişim: (1 − 0,5 + 2) / 3 = 0,8333…
    expect(proje1.program).toEqual([
      {
        yetkinlik: "İletişim",
        ortalama: 2.5 / 3,
        katilimciSayisi: 3,
        yon: "artis",
      },
      {
        yetkinlik: "Takım çalışması",
        ortalama: 0,
        katilimciSayisi: 1,
        yon: "degisim_yok",
      },
    ]);
  });
});

describe("iterasyonlar ve seçim", () => {
  const veri = envanterVerisiniKur(
    girdi([satir(K1, "y1", 1, 2, 3, 1), satir(K1, "y1", 2, 3, 3.5, 0.5)]),
  );

  it("iterasyonlar başlangıç gününe göre eskiden yeniye", () => {
    expect(veri.iterasyonlar.map((i) => i.ad)).toEqual(["Proje 1", "Proje 2"]);
  });

  it("seçili sprintin iterasyonu ve ona kadar sırayla", () => {
    const s = seciliIterasyonlar(veri, "20");
    expect(s.secili?.ad).toBe("Proje 2");
    expect(s.sirayla.map((i) => i.ad)).toEqual(["Proje 1", "Proje 2"]);
    expect(seciliIterasyonlar(veri, "10").sirayla.map((i) => i.ad)).toEqual([
      "Proje 1",
    ]);
  });

  it("sprinti olmayan ya da iterasyonu bilinmeyen dönemde seçim boş", () => {
    expect(seciliIterasyonlar(veri, null).secili).toBeNull();
    expect(seciliIterasyonlar(veri, "99").secili).toBeNull();
  });

  it("satırı olmayan iterasyon da listede (boş)", () => {
    const bos = envanterVerisiniKur(girdi([satir(K1, "y1", 1, 2, 3, 1)]));
    expect(bos.iterasyonlar.map((i) => i.katilimcilar.length)).toEqual([1, 0]);
  });

  it("görünüm yoksa bölüm veri yok der, iterasyon yok", () => {
    expect(envanterVerisiniKur(girdi(null))).toMatchObject({
      gorunumVar: false,
      iterasyonlar: [],
    });
  });
});

describe("yardımcılar", () => {
  it("yön: iki ondalıkta 0 değişim yok", () => {
    expect(yonu(0.3)).toBe("artis");
    expect(yonu(-0.01)).toBe("azalis");
    expect(yonu(0.004)).toBe("degisim_yok");
    expect(yonu(null)).toBeNull();
  });

  it("beklenen sonuç metinleri", () => {
    expect(beklenenSonuc(null, null)).toBe(
      "Başlangıç ve bitiş envanteri bekleniyor",
    );
    expect(beklenenSonuc(2, 3)).toBe("Fark 360°'tan bekleniyor");
  });

  it("görünüm satırı şeması: boş değerler eksik sayılır", () => {
    const sonuc = envanterFarkiSemasi.safeParse({
      participant_id: K1,
      competency_id: "y1",
      iteration_id: "3",
      baseline_score: "2.50",
      end_score: null,
      inventory_gap: null,
      baseline_result_status: "published",
      end_result_status: null,
    });
    expect(sonuc.success && sonuc.data).toMatchObject({
      iteration_id: 3,
      baseline_score: 2.5,
      end_score: undefined,
    });
  });
});
