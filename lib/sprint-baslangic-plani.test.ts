import { describe, expect, it } from "vitest";

import {
  epicMi,
  PLAN_VERISI_YOK_METNI,
  planGorunumu,
  planKaydiAl,
  planKaydiAlinmali,
  planKaydiEkle,
  type PlanGoreviGirdisi,
} from "./sprint-baslangic-plani";

const AN = "2026-12-07T06:00:00.000Z";

function gorev(
  id: string,
  digerleri: Partial<PlanGoreviGirdisi> = {},
): PlanGoreviGirdisi {
  return {
    id,
    ad: `Kart ${id}`,
    ustGorevId: null,
    ekip: "izleme",
    bitisTarihi: "2026-12-18",
    aktif: true,
    ...digerleri,
  };
}

describe("epicMi", () => {
  it("üst görevi olmayan kart epic, alt görev değil", () => {
    expect(epicMi({ ustGorevId: null })).toBe(true);
    expect(epicMi({ ustGorevId: "E-1" })).toBe(false);
  });
});

describe("planKaydiAl (AC-41.1)", () => {
  it("yeni başlayan sprintte kimlik, ad, sorumlu ekip ve ilk teslim tarihiyle kayıt oluşuyor", () => {
    const kayit = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1"), gorev("E-2", { ekip: null, bitisTarihi: null })],
      kayitZamani: AN,
    });
    expect(kayit).toEqual({
      sprintId: 6,
      kayitZamani: AN,
      epicler: [
        {
          id: "E-1",
          ad: "Kart E-1",
          ekip: "izleme",
          ilkTeslimTarihi: "2026-12-18",
        },
        { id: "E-2", ad: "Kart E-2", ekip: null, ilkTeslimTarihi: null },
      ],
    });
  });

  it("teslim tarihi sonradan değişince kayıttaki ilk teslim tarihi değişmiyor", () => {
    const gorevler = [gorev("E-1")];
    const kayit = planKaydiAl({ sprintId: 6, gorevler, kayitZamani: AN });

    // ClickUp'ta tarih ertelendi; senkron görevi yeni tarihle güncelledi.
    gorevler[0] = gorev("E-1", { bitisTarihi: "2026-12-25" });
    expect(kayit.epicler[0]?.ilkTeslimTarihi).toBe("2026-12-18");

    // Kayıt dondurulmuş: yerinde değiştirilemez.
    expect(() => {
      (kayit.epicler[0] as { ilkTeslimTarihi: string }).ilkTeslimTarihi =
        "2026-12-25";
    }).toThrow(TypeError);
    expect(Object.isFrozen(kayit.epicler)).toBe(true);
  });

  it("yalnızca alt görevi sprintte olan epic kayıtta yer almıyor", () => {
    // E-9'un kendisi başka sprintte; yalnızca alt görevi A-1 bu sprintte.
    const kayit = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1"), gorev("A-1", { ustGorevId: "E-9" })],
      kayitZamani: AN,
    });
    expect(kayit.epicler.map((e) => e.id)).toEqual(["E-1"]);
  });

  it("alt görevleri de sprintte olan epic bir kez yer alıyor", () => {
    const kayit = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1"), gorev("A-1", { ustGorevId: "E-1" })],
      kayitZamani: AN,
    });
    expect(kayit.epicler.map((e) => e.id)).toEqual(["E-1"]);
  });

  it("aynı epic iki kez gelirse bir kez, son haliyle", () => {
    const kayit = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1"), gorev("E-1", { ad: "Yeni ad" })],
      kayitZamani: AN,
    });
    expect(kayit.epicler).toHaveLength(1);
    expect(kayit.epicler[0]?.ad).toBe("Yeni ad");
  });

  it("silinen ya da arşivlenen epic alınmıyor", () => {
    const kayit = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1"), gorev("E-2", { aktif: false })],
      kayitZamani: AN,
    });
    expect(kayit.epicler.map((e) => e.id)).toEqual(["E-1"]);
  });

  it("epic'i olmayan sprintte boş plan kaydı oluşuyor", () => {
    expect(
      planKaydiAl({ sprintId: 6, gorevler: [], kayitZamani: AN }).epicler,
    ).toEqual([]);
  });

  it("sprint kimliği geçersizse, tarih biçimi bozuksa ya da zaman geçersizse hata", () => {
    for (const sprintId of [0, -1, 1.5, Number.NaN]) {
      expect(() => planKaydiAl({ sprintId, gorevler: [] })).toThrow();
    }
    expect(() =>
      planKaydiAl({
        sprintId: 6,
        gorevler: [gorev("E-1", { bitisTarihi: "18.12.2026" })],
        kayitZamani: AN,
      }),
    ).toThrow();
    expect(() =>
      planKaydiAl({ sprintId: 6, gorevler: [], kayitZamani: "dün" }),
    ).toThrow(RangeError);
  });
});

describe("planKaydiAlinmali", () => {
  const sprint = { id: 6, baslangic: "2026-12-07" };

  it("sprintin başlangıç gününde ve kayıt yoksa alınır", () => {
    expect(planKaydiAlinmali(sprint, "2026-12-07", [])).toBe(true);
  });

  it("sprint ortasında alınmaz (tarihler ertelenmiş olabilir)", () => {
    expect(planKaydiAlinmali(sprint, "2026-12-08", [])).toBe(false);
    expect(planKaydiAlinmali(sprint, "2026-12-10", [])).toBe(false);
  });

  it("sprint başlamadıysa alınmaz", () => {
    expect(planKaydiAlinmali(sprint, "2026-12-06", [])).toBe(false);
  });

  it("bitmiş sprint için geriye dönük alınmaz", () => {
    expect(planKaydiAlinmali(sprint, "2026-12-21", [])).toBe(false);
  });

  it("kayıt zaten varsa yeniden alınmaz", () => {
    expect(planKaydiAlinmali(sprint, "2026-12-07", [{ sprintId: 6 }])).toBe(
      false,
    );
  });
});

describe("planKaydiEkle", () => {
  const kayit = planKaydiAl({
    sprintId: 6,
    gorevler: [gorev("E-1")],
    kayitZamani: AN,
  });

  it("yeni sprintin kaydı ekleniyor", () => {
    expect(planKaydiEkle([], kayit)).toEqual([kayit]);
  });

  it("aynı sprint için ikinci kayıt reddediliyor; ilk kayıt değişmiyor", () => {
    const ikinci = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1", { bitisTarihi: "2026-12-25" })],
      kayitZamani: AN,
    });
    expect(() => planKaydiEkle([kayit], ikinci)).toThrow(/zaten var/);
  });
});

describe("planGorunumu", () => {
  it("kayıt yoksa 'Başlangıç planı kaydı bulunmuyor'", () => {
    expect(planGorunumu(null)).toEqual({
      durum: "veri_yok",
      metin: PLAN_VERISI_YOK_METNI,
    });
    expect(planGorunumu(undefined).durum).toBe("veri_yok");
  });

  it("geçerli kayıt doğrulanıp dondurulmuş döner", () => {
    const kayit = planKaydiAl({
      sprintId: 6,
      gorevler: [gorev("E-1")],
      kayitZamani: AN,
    });
    const gorunum = planGorunumu(JSON.parse(JSON.stringify(kayit)));
    expect(gorunum).toEqual({ durum: "var", kayit });
    if (gorunum.durum === "var")
      expect(Object.isFrozen(gorunum.kayit)).toBe(true);
  });

  it("bozuk kayıt sessizce gösterilmiyor", () => {
    expect(() => planGorunumu({ sprintId: 6 })).toThrow();
    expect(() =>
      planGorunumu({ sprintId: 6, kayitZamani: AN, epicler: [], fazla: 1 }),
    ).toThrow();
  });
});
