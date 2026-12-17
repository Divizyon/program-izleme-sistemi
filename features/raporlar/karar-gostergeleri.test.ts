import { describe, expect, it } from "vitest";

import type { Sprint } from "@/lib/ekip-listesi";
import type { GelisimSatiri } from "@/lib/gelisim-sutunu";
import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";
import type { OncekiAyOkumasi } from "@/lib/onceki-ay-oku";
import { AY_TAMAMLANMADI, VERI_YOK } from "@/lib/rapor-kurallari";

import { AYLIK_GOSTERGELER, gostergeListesi } from "./gostergeler";
import {
  aylikDegisimMetni,
  aySonuSprinti,
  DONEM_SONUCU_YOK,
  donemSonucuGostergesi,
  ONCEKI_AY_VERISI_YOK_METNI,
  sprintGostergeleri,
  talepYanitGostergesi,
  urunHedefiGostergesi,
  type SaklananIkiAy,
} from "./karar-gostergeleri";
import type { SprintOzeti } from "./sprint-ozeti";

const BU_AY = "2026-12";

function ay(
  ay: string,
  d: Record<string, number | [number, boolean]>,
): OncekiAyOkumasi {
  return {
    durum: "tamam",
    ay,
    degerler: new Map(
      Object.entries(d).map(([k, v]) => [
        k,
        Array.isArray(v)
          ? { deger: v[0], kismi: v[1] }
          : { deger: v, kismi: false },
      ]),
    ),
  };
}

const SAKLANAN: SaklananIkiAy = {
  bu: ay("2026-11", {
    katilim_devam: 80,
    destek_ilk_yanit: 2 * 3_600_000,
    urun_gerceklesen: 8,
  }),
  onceki: ay("2026-10", { katilim_devam: 74 }),
};

describe("aylikDegisimMetni", () => {
  it("biten ayda iki ay sonu değerinin farkı, E8'in metniyle", () => {
    expect(aylikDegisimMetni("katilim_devam", "2026-11", BU_AY, SAKLANAN)).toBe(
      "+6 puan",
    );
  });

  it("önceki ay verisi yoksa yazar, 0 yazmaz", () => {
    expect(
      aylikDegisimMetni("urun_gerceklesen", "2026-11", BU_AY, SAKLANAN),
    ).toBe(ONCEKI_AY_VERISI_YOK_METNI);
  });

  it("kısmi veride E8'in kısmi veri işareti", () => {
    const kismi: SaklananIkiAy = {
      bu: ay("2026-12", { katilim_devam: 80 }),
      onceki: ay("2026-11", { katilim_devam: [70, true] }),
    };
    expect(
      aylikDegisimMetni("katilim_devam", "2026-12", "2027-01", kismi),
    ).toBe("+10 puan · kısmi veri");
  });

  it("içinde bulunulan ay saklanmadı: Ay tamamlanmadı", () => {
    expect(aylikDegisimMetni("katilim_devam", BU_AY, BU_AY, SAKLANAN)).toBe(
      AY_TAMAMLANMADI,
    );
  });

  it("ay değeri yoksa ya da okunamadıysa Veri yok", () => {
    expect(
      aylikDegisimMetni("katilim_devam", "2026-11", BU_AY, {
        bu: ay("2026-11", {}),
        onceki: ay("2026-10", {}),
      }),
    ).toBe(VERI_YOK);
    expect(
      aylikDegisimMetni("katilim_devam", "2026-11", BU_AY, {
        bu: { durum: "hata" },
        onceki: ay("2026-10", {}),
      }),
    ).toBe(VERI_YOK);
    expect(aylikDegisimMetni("katilim_devam", "2026-11", BU_AY, null)).toBe(
      VERI_YOK,
    );
  });
});

const sprint = (id: number, baslangic: string, bitis: string): Sprint => ({
  id,
  programId: 1,
  ad: `Sprint ${id}`,
  baslangic,
  bitis,
});

describe("aySonuSprinti", () => {
  const sprintler = [
    sprint(3, "2026-11-17", "2026-11-28"),
    sprint(4, "2026-12-01", "2026-12-12"),
    sprint(5, "2026-12-15", "2026-12-26"),
  ];

  it("ayın son gününe kadar tamamlanmış en son sprint", () => {
    expect(aySonuSprinti(sprintler, "2026-11", "2026-12-17")?.id).toBe(3);
    expect(aySonuSprinti(sprintler, "2026-12", "2027-01-05")?.id).toBe(5);
  });

  it("süren sprint sayılmaz", () => {
    expect(aySonuSprinti(sprintler, "2026-12", "2026-12-17")?.id).toBe(4);
    expect(aySonuSprinti(sprintler, "2026-12", "2026-12-26")?.id).toBe(4);
  });

  it("tamamlanmış sprint yoksa null", () => {
    expect(aySonuSprinti(sprintler, "2026-10", "2026-12-17")).toBeNull();
  });
});

describe("sprintGostergeleri", () => {
  const ozet = (planUyumu: number | null, geride: string[]): SprintOzeti => ({
    tur: "ozet",
    sprint: sprint(4, "2026-12-01", "2026-12-12"),
    devam: null,
    planlanan: 4,
    tamamlanan: 2,
    bekleyen: 2,
    planUyumu,
    gerideEkipler: geride,
    devamOrani: null,
    planDegisikligi: null,
    uyarilar: null,
    ekipler: [],
  });

  it("değerler sprint özetinden; açıklamada sprint adı", () => {
    expect(sprintGostergeleri(ozet(50, ["Ekip A", "Ekip B"]))).toEqual({
      planUyumu: { durum: "var", deger: "%50,0", aciklama: "Sprint 4" },
      gerideEkip: { durum: "var", deger: "2", aciklama: "Sprint 4" },
    });
  });

  it("geride ekip yoksa 0; planlanan iş yoksa plan uyumu Veri yok", () => {
    const g = sprintGostergeleri(ozet(null, []));
    expect(g.planUyumu).toEqual({ durum: "yok" });
    expect(g.gerideEkip).toMatchObject({ durum: "var", deger: "0" });
  });

  it("sprint yoksa ikisi de Veri yok", () => {
    expect(sprintGostergeleri(null)).toEqual({
      planUyumu: { durum: "yok" },
      gerideEkip: { durum: "yok" },
    });
  });
});

describe("talepYanitGostergesi", () => {
  it("içinde bulunulan ayda E6'nın güncel değeri", () => {
    expect(talepYanitGostergesi(BU_AY, BU_AY, 45 * 60_000, null)).toEqual({
      durum: "var",
      deger: "45 dk",
    });
  });

  it("biten ayda ay sonunda saklanan değer", () => {
    expect(talepYanitGostergesi("2026-11", BU_AY, undefined, SAKLANAN)).toEqual(
      { durum: "var", deger: "2 sa" },
    );
  });

  it("okunamadıysa ya da saklanan yoksa Veri yok", () => {
    expect(talepYanitGostergesi(BU_AY, BU_AY, undefined, null)).toEqual({
      durum: "yok",
    });
    expect(
      talepYanitGostergesi("2026-10", BU_AY, undefined, {
        bu: ay("2026-10", {}),
        onceki: ay("2026-09", {}),
      }),
    ).toEqual({ durum: "yok" });
  });
});

describe("urunHedefiGostergesi", () => {
  const veri = (
    hedef: number | null,
    gerceklesen = 5,
  ): HedefGerceklesenVerisi =>
    ({
      durum: "tamam",
      donem: { baslangic: "2026-11-01", bitis: "2027-02-28" },
      bolum: {
        durum: "tamam",
        hedef,
        hedefMetni: hedef === null ? "Hedef girilmedi" : `${hedef} ürün`,
        gerceklesen,
        tamamlanmaYuzdesi: null,
        tarihsizUrunSayisi: 0,
        dagilimlar: { sprint: [], ekip: [], olgunluk: [] },
      },
      sonGuncelleme: null,
    }) as HedefGerceklesenVerisi;

  it("içinde bulunulan ayda E6'nın güncel gerçekleşeni", () => {
    expect(urunHedefiGostergesi(BU_AY, BU_AY, veri(20, 5), null)).toEqual({
      durum: "var",
      deger: "5 / 20 ürün · %25",
    });
  });

  it("biten ayda E8'in ay sonu değeri", () => {
    expect(
      urunHedefiGostergesi("2026-11", BU_AY, veri(20, 5), SAKLANAN),
    ).toEqual({ durum: "var", deger: "8 / 20 ürün · %40" });
  });

  it("hedef girilmemişse Hedef girilmedi", () => {
    expect(urunHedefiGostergesi(BU_AY, BU_AY, veri(null), null)).toEqual({
      durum: "var",
      deger: "Hedef girilmedi",
    });
  });

  it("veri gelmezse Veri yok", () => {
    expect(urunHedefiGostergesi(BU_AY, BU_AY, { durum: "hata" }, null)).toEqual(
      { durum: "yok" },
    );
    expect(urunHedefiGostergesi("2026-10", BU_AY, veri(20), null)).toEqual({
      durum: "yok",
    });
  });
});

describe("donemSonucuGostergesi", () => {
  const satir = (
    sprintId: number,
    published_at: string | undefined,
    result_status = "published",
  ): GelisimSatiri =>
    ({
      period_id: `p${sprintId}`,
      sprint_id: sprintId,
      team_id: 1,
      result_status,
      published_at,
      sprint_average_score: 3.5,
    }) as GelisimSatiri;
  const adlar = new Map([
    [3, "Sprint 3"],
    [4, "Sprint 4"],
  ]);

  it("ayın sonu itibarıyla son kapanan dönemin adı; puan yok", () => {
    const o = donemSonucuGostergesi(
      "2026-12",
      [satir(3, "2026-11-30T10:00:00Z"), satir(4, "2026-12-14T10:00:00Z")],
      adlar,
    );
    expect(o).toEqual({ durum: "var", deger: "Sprint 4" });
  });

  it("ay sonundan sonra yayımlanan dönem sayılmaz (Türkiye günü)", () => {
    // 30 Kasım 22:00 UTC = 1 Aralık 01:00 Türkiye: Aralık'a düşer.
    const o = donemSonucuGostergesi(
      "2026-11",
      [satir(3, "2026-11-20T10:00:00Z"), satir(4, "2026-11-30T22:00:00Z")],
      adlar,
    );
    expect(o).toEqual({ durum: "var", deger: "Sprint 3" });
  });

  it("o ay yeni dönem kapanmadıysa Bu ay yeni dönem sonucu yok", () => {
    expect(
      donemSonucuGostergesi(
        "2026-12",
        [satir(3, "2026-11-20T10:00:00Z")],
        adlar,
      ),
    ).toEqual({ durum: "var", deger: DONEM_SONUCU_YOK });
  });

  it("yayımlanmamış dönem sayılmaz; okunamadıysa Veri yok", () => {
    expect(
      donemSonucuGostergesi(
        "2026-12",
        [satir(4, "2026-12-14T10:00:00Z", "approved")],
        adlar,
      ),
    ).toEqual({ durum: "var", deger: DONEM_SONUCU_YOK });
    expect(donemSonucuGostergesi("2026-12", null, adlar)).toEqual({
      durum: "yok",
    });
  });
});

describe("liste (E9-T03)", () => {
  it("yeni göstergeler kaynak gruplarında; değişim yalnız E8'de olanlarda", () => {
    const gruplar = gostergeListesi(AYLIK_GOSTERGELER, {
      devam_orani: { durum: "var", deger: "%80,0", degisim: "+6 puan" },
      sprint_plan_uyumu: { durum: "var", deger: "%50,0", aciklama: "Sprint 4" },
    });
    expect(gruplar.map((g) => [g.ad, g.gostergeler.map((x) => x.ad)])).toEqual([
      ["Katılım", ["Devam oranı"]],
      ["Üretim", ["Sprint plan uyumu", "Geride kalan ekip sayısı"]],
      ["Gelişim", ["Dönem sonucu"]],
      ["Program İlerlemesi", ["Talep yanıt süresi", "Ürün hedefi"]],
    ]);
    const [katilim, uretim] = gruplar;
    expect(katilim?.gostergeler[0]?.degisim).toBe("+6 puan");
    expect(uretim?.gostergeler[0]).toMatchObject({
      deger: "%50,0",
      aciklama: "Sprint 4",
      degisim: null,
    });
    // Veri gelmeyen gösterge "Veri yok"; 0 ya da boş değil.
    expect(uretim?.gostergeler[1]?.deger).toBe(VERI_YOK);
    expect(
      AYLIK_GOSTERGELER.filter((t) => "degisim" in t).map((t) => t.kod),
    ).toEqual(["devam_orani", "talep_yanit_suresi", "urun_hedefi"]);
  });
});
