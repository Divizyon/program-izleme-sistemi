import { describe, expect, it } from "vitest";

import type { EtkinlikSatiri } from "@/lib/etkinlik-verisi";

import {
  ayinEtkinlikleri,
  ayIzgarasi,
  ayKaydir,
  aySec,
  durumAdi,
  ekranEtkinligi,
  etkinlikDurumu,
  filtrele,
  filtreCipleri,
  haftalaraGrupla,
  haftaninEtkinlikleri,
  haftalikKatilim,
  konumlanilacakHafta,
  ozetEtkinligi,
  planlananZamanMetni,
  planOzeti,
  sprintEtiketi,
  sprintSec,
  tarihSec,
  turKatilimlari,
  turKodu,
  varsayilanFiltre,
  type EkranEtkinligi,
  type SprintSecenegi,
} from "./etkinlikler";

// Örnek veri (PO rehberi, 11 Aralık 2026 · "Örnek veri setinde bulunması
// gerekenler"in etkinlik kısmı). Saatler Türkiye saati (UTC+3).
function satir(
  id: string,
  gun: string,
  baslangic: string,
  bitis: string | null,
  ek: Partial<EtkinlikSatiri> = {},
): EtkinlikSatiri {
  const an = (saat: string) => `${gun}T${saat}:00+03:00`;
  return {
    id,
    gun,
    ad: `Etkinlik ${id}`,
    tur: "Topluluk Buluşması",
    tarihMetni: gun.split("-").reverse().join("."),
    baslangicSaati: baslangic,
    bitisSaati: bitis ?? "Belirtilmemiş",
    baslangicAni: an(baslangic),
    bitisAni: bitis === null ? null : an(bitis),
    kayit: { durum: "kayit_yok", metin: "Kayıt yok" },
    katilim: { katilan: 0, eslesmeyen: 0, katilanEkipleri: [] },
    ...ek,
  };
}

const ORNEK: EkranEtkinligi[] = [
  // Sprint etkinliği; gerçekleşmiş ve kesinleşmiş.
  satir("1", "2026-12-02", "10:00", "13:00", {
    ad: "Sprint 3 Teknik Atölye",
    tur: "teknik atölye",
  }),
  // Sprint dışı; gerçekleşmiş.
  satir("2", "2026-12-04", "18:00", "20:00", {
    tur: "Farkındalık Etkinliği",
  }),
  // Aynı adı taşıyan iki etkinlik (farklı tarih).
  satir("3", "2026-12-10", "19:00", "21:00", { ad: "Demo Gecesi" }),
  satir("4", "2026-12-17", "19:00", "21:00", { ad: "Demo Gecesi" }),
  // Kartın örneği: 19 Aralık 19.00–22.00.
  satir("5", "2026-12-19", "19:00", "22:00", {
    tur: "Ürün ve Beceri Geliştirme Atölyesi",
  }),
  // Türü eksik (T10.1 "Belirtilmemiş" verir).
  satir("6", "2026-12-19", "09:00", "10:00", { tur: "Belirtilmemiş" }),
  // Bitişi eksik.
  satir("7", "2026-12-11", "14:00", null),
  // Başka ay.
  satir("8", "2027-01-05", "10:00", "12:00"),
].map(ekranEtkinligi);

const bul = (id: string) => ORNEK.find((e) => e.id === id)!;
const tr = (gun: string, saat: string) => new Date(`${gun}T${saat}:00+03:00`);

const SIMDI = tr("2026-12-12", "15:00");
const BUGUN = "2026-12-12";

const SPRINT: SprintSecenegi = {
  id: "3",
  ad: "Sprint 3",
  baslangic: "2026-12-08",
  bitis: "2026-12-21",
};

describe("etkinlik durumu", () => {
  it("planlanan bitiş geçince Gerçekleşti; 22.00'de Planlandı, 22.01'de Gerçekleşti", () => {
    const e = bul("5");
    expect(etkinlikDurumu(e, tr("2026-12-19", "18:59"))).toBe("planlandi");
    expect(etkinlikDurumu(e, tr("2026-12-19", "20:00"))).toBe("planlandi");
    expect(etkinlikDurumu(e, tr("2026-12-19", "22:00"))).toBe("planlandi");
    expect(etkinlikDurumu(e, tr("2026-12-19", "22:01"))).toBe("gerceklesti");
  });

  it("bitişi eksik etkinlik günü bitince Gerçekleşti olur", () => {
    const e = bul("7");
    expect(etkinlikDurumu(e, tr("2026-12-11", "23:59"))).toBe("planlandi");
    expect(etkinlikDurumu(e, tr("2026-12-12", "00:00"))).toBe("gerceklesti");
  });

  it("yalnızca iki durum vardır", () => {
    expect(durumAdi("planlandi")).toBe("Planlandı");
    expect(durumAdi("gerceklesti")).toBe("Gerçekleşti");
  });
});

describe("tür", () => {
  it("dört türü büyük/küçük harf ve boşluk farkı gözetmeden tanır", () => {
    expect(turKodu("  TEKNİK   atölye ")).toBe("teknik_atolye");
    expect(turKodu("Teknik Atölye (sprint etkinliği)")).toBe("teknik_atolye");
    expect(turKodu("Topluluk Buluşması")).toBe("topluluk_bulusmasi");
    expect(turKodu("program_gunu")).toBeNull();
    expect(turKodu("Belirtilmemiş")).toBeNull();
  });

  it("ekranda tanınan tür adıyla, tanınmayan Günlük'teki değeriyle görünür", () => {
    expect(bul("1").turAdi).toBe("Teknik Atölye (sprint etkinliği)");
    expect(bul("6").turAdi).toBe("Belirtilmemiş");
  });

  it("tarayıcıya kayıt olanların adları gitmez, yalnızca sayısı gider (T10.3)", () => {
    const e = ekranEtkinligi(
      satir("9", "2026-12-20", "10:00", "11:00", {
        kayit: {
          durum: "var",
          sayi: 2,
          adlar: ["Ali", "Ece"],
          kullaniciIdleri: ["u1"],
          eslesmeyenAdlar: ["Ece"],
        },
      }),
    );
    expect(JSON.stringify(e)).not.toContain("Ali");
    expect(JSON.stringify(e)).not.toContain("u1");
    expect(e.kayit).toEqual({ durum: "var", sayi: 2 });
  });

  it("planlanan tarih-saat tek satırda", () => {
    expect(planlananZamanMetni(bul("5"))).toBe("19.12.2026 19:00 – 22:00");
  });
});

describe("filtreler", () => {
  it("açılışta bulunulan ay seçili, başka filtre yok", () => {
    expect(varsayilanFiltre(BUGUN)).toEqual({
      baslangic: "2026-12-01",
      bitis: "2026-12-31",
      sprintId: null,
      turler: [],
      durumlar: [],
    });
    const ids = filtrele(ORNEK, varsayilanFiltre(BUGUN), SIMDI).map(
      (e) => e.id,
    );
    expect(ids).toEqual(["1", "2", "3", "7", "4", "6", "5"]);
  });

  it("sprint seçilince liste sprintin aralığına daralır; kaldırılınca bulunulan aya döner", () => {
    const f = sprintSec(varsayilanFiltre(BUGUN), SPRINT, BUGUN);
    expect(f).toMatchObject({
      baslangic: "2026-12-08",
      bitis: "2026-12-21",
      sprintId: "3",
    });
    expect(filtrele(ORNEK, f, SIMDI).map((e) => e.id)).toEqual([
      "3",
      "7",
      "4",
      "6",
      "5",
    ]);
    expect(sprintSec(f, null, BUGUN)).toEqual(varsayilanFiltre(BUGUN));
    expect(sprintEtiketi(SPRINT)).toBe("Sprint 3 · 08.12.2026 – 21.12.2026");
  });

  it("tarih elle değişince sprint seçimi kalkar; ters aralık düzelir", () => {
    const f = sprintSec(varsayilanFiltre(BUGUN), SPRINT, BUGUN);
    expect(tarihSec(f, "2026-12-20", "2026-12-10")).toMatchObject({
      baslangic: "2026-12-10",
      bitis: "2026-12-20",
      sprintId: null,
    });
  });

  it("tür ve durumda birden çok değer seçilebilir", () => {
    const f = {
      ...varsayilanFiltre(BUGUN),
      turler: ["teknik_atolye", "farkindalik_etkinligi"] as const,
    };
    expect(filtrele(ORNEK, f, SIMDI).map((e) => e.id)).toEqual(["1", "2"]);

    const d = {
      ...varsayilanFiltre(BUGUN),
      durumlar: ["planlandi", "gerceklesti"] as const,
    };
    expect(filtrele(ORNEK, d, SIMDI)).toHaveLength(7);
    const p = { ...varsayilanFiltre(BUGUN), durumlar: ["planlandi"] as const };
    expect(filtrele(ORNEK, p, SIMDI).map((e) => e.id)).toEqual(["4", "6", "5"]);
  });

  it("türü dört türden biri olmayan etkinlik tür filtresine uymaz", () => {
    const f = {
      ...varsayilanFiltre(BUGUN),
      turler: ["topluluk_bulusmasi"] as const,
    };
    expect(filtrele(ORNEK, f, SIMDI).map((e) => e.id)).not.toContain("6");
  });

  it("seçili filtreler çip olur, her çip kendi filtresini kaldırır", () => {
    const f = {
      ...sprintSec(varsayilanFiltre(BUGUN), SPRINT, BUGUN),
      turler: ["teknik_atolye"] as const,
      durumlar: ["gerceklesti"] as const,
    };
    const cipler = filtreCipleri(f, [SPRINT], BUGUN);
    expect(cipler.map((c) => c.metin)).toEqual([
      "Sprint: Sprint 3 · 08.12.2026 – 21.12.2026",
      "Tür: Teknik Atölye (sprint etkinliği)",
      "Durum: Gerçekleşti",
    ]);
    expect(cipler[0].kaldir).toMatchObject({
      baslangic: "2026-12-01",
      sprintId: null,
      turler: ["teknik_atolye"],
    });
    expect(cipler[1].kaldir.turler).toEqual([]);
    expect(cipler[2].kaldir.durumlar).toEqual([]);
  });

  it("açılış ayı çip değildir; elle seçilen tarih çiptir ve kaldırılınca aya döner", () => {
    expect(filtreCipleri(varsayilanFiltre(BUGUN), [], BUGUN)).toEqual([]);
    const f = tarihSec(varsayilanFiltre(BUGUN), "2026-12-10", "2026-12-20");
    const [cip] = filtreCipleri(f, [], BUGUN);
    expect(cip.metin).toBe("Tarih: 10.12.2026 – 20.12.2026");
    expect(cip.kaldir).toEqual(varsayilanFiltre(BUGUN));
  });
});

describe("plan özeti", () => {
  it("planlanan, gerçekleşen ve plan uyumu süzülmüş listeden sayılır", () => {
    const liste = filtrele(ORNEK, varsayilanFiltre(BUGUN), SIMDI);
    // 12 Aralık 15.00: 1, 2, 3, 7 gerçekleşti; 4, 5, 6 planlandı.
    expect(planOzeti(liste, SIMDI)).toEqual({
      planlanan: 7,
      gerceklesen: 4,
      uyumYuzdesi: 57,
    });
  });

  it("filtre değişince özet de değişir", () => {
    const f = sprintSec(varsayilanFiltre(BUGUN), SPRINT, BUGUN);
    expect(planOzeti(filtrele(ORNEK, f, SIMDI), SIMDI)).toEqual({
      planlanan: 5,
      gerceklesen: 2,
      uyumYuzdesi: 40,
    });
  });

  it("planlanan yoksa yüzde yok", () => {
    expect(planOzeti([], SIMDI)).toEqual({
      planlanan: 0,
      gerceklesen: 0,
      uyumYuzdesi: null,
    });
  });
});

describe("liste: haftalara gruplu", () => {
  const gruplar = haftalaraGrupla(
    filtrele(ORNEK, varsayilanFiltre(BUGUN), SIMDI),
  );

  it("Pazartesi–Pazar haftaları, başlıkta tarih aralığı, içerde tarih sırası", () => {
    expect(gruplar.map((g) => g.baslik)).toEqual([
      "30.11.2026 – 06.12.2026",
      "07.12.2026 – 13.12.2026",
      "14.12.2026 – 20.12.2026",
    ]);
    expect(gruplar[2].etkinlikler.map((e) => e.id)).toEqual(["4", "6", "5"]);
  });

  it("açılışta bulunulan haftaya konumlanır; yoksa sonraki, o da yoksa son hafta", () => {
    expect(konumlanilacakHafta(gruplar, BUGUN)).toBe("2026-12-07");
    expect(
      konumlanilacakHafta(gruplar.slice(0, 1).concat(gruplar[2]), BUGUN),
    ).toBe("2026-12-14");
    expect(konumlanilacakHafta(gruplar.slice(0, 1), BUGUN)).toBe("2026-11-30");
    expect(konumlanilacakHafta([], BUGUN)).toBeNull();
  });
});

describe("takvim", () => {
  const liste = filtrele(ORNEK, varsayilanFiltre(BUGUN), SIMDI);

  it("Pazartesi'den başlayan tam haftalar; dolgu günleri boş", () => {
    const izgara = ayIzgarasi("2026-12-01", liste);
    expect(izgara).toHaveLength(5);
    expect(izgara[0][0]).toMatchObject({ gun: "2026-11-30", buAy: false });
    expect(izgara[4][6]).toMatchObject({ gun: "2027-01-03", buAy: false });
    expect(
      izgara.flat().every((h) => h.etkinlikler.length === 0 || h.buAy),
    ).toBe(true);
  });

  it("gün hücresinde saat sırası", () => {
    const hucre = ayIzgarasi("2026-12-01", liste)
      .flat()
      .find((h) => h.gun === "2026-12-19")!;
    expect(hucre.etkinlikler.map((e) => e.baslangicSaati)).toEqual([
      "09:00",
      "19:00",
    ]);
  });

  it("takvimdeki ay ile liste aynı etkinlikleri gösterir", () => {
    const takvimde = ayIzgarasi("2026-12-01", liste)
      .flat()
      .flatMap((h) => h.etkinlikler.map((e) => e.id))
      .sort();
    expect(takvimde).toEqual(liste.map((e) => e.id).sort());
  });

  it("önceki / sonraki ay tarih filtresinin yerine geçer, sprint kalkar", () => {
    const f = sprintSec(varsayilanFiltre(BUGUN), SPRINT, BUGUN);
    expect(ayKaydir("2026-12-15", 1)).toBe("2027-01-01");
    expect(ayKaydir("2026-01-31", -1)).toBe("2025-12-01");
    expect(aySec(f, ayKaydir(f.baslangic, 1))).toMatchObject({
      baslangic: "2027-01-01",
      bitis: "2027-01-31",
      sprintId: null,
    });
    expect(
      filtrele(ORNEK, aySec(f, "2027-01-01"), SIMDI).map((e) => e.id),
    ).toEqual(["8"]);
  });
});

describe("ozetEtkinligi (E10-T05)", () => {
  const e = (ek: Partial<EtkinlikSatiri> = {}) =>
    ekranEtkinligi(satir("9", "2026-12-07", "18:00", "20:00", ek));
  const tr = (s: string) => new Date(`${s}+03:00`);

  it("gerçekleşmemiş etkinlikte katılan yok, kesinleşmedi", () => {
    expect(ozetEtkinligi(e(), tr("2026-12-07T19:00:00"))).toMatchObject({
      gerceklesti: false,
      kesinlesti: false,
      katilan: null,
    });
  });

  it("ertesi gün 23:59'a kadar kesinleşmez, sonra kesinleşir", () => {
    const k = e({
      kayit: {
        durum: "var",
        sayi: 10,
        adlar: [],
        kullaniciIdleri: [],
        eslesmeyenAdlar: [],
      },
      katilim: { katilan: 1, eslesmeyen: 0, katilanEkipleri: ["4"] },
    });
    expect(ozetEtkinligi(k, tr("2026-12-08T23:00:00")).kesinlesti).toBe(false);
    expect(ozetEtkinligi(k, tr("2026-12-09T00:01:00"))).toEqual({
      id: "9",
      gerceklesti: true,
      kesinlesti: true,
      sprint: false,
      katilan: 1,
      kayit: 10,
      katilanEkipleri: ["4"],
    });
  });

  it("Teknik Atölye sprint etkinliğidir; kayıt 0 ya da yoksa kayıt null", () => {
    const simdi = tr("2026-12-10T12:00:00");
    expect(ozetEtkinligi(e({ tur: "Teknik Atölye" }), simdi).sprint).toBe(true);
    expect(ozetEtkinligi(e(), simdi).kayit).toBeNull();
    expect(
      ozetEtkinligi(
        e({
          kayit: {
            durum: "var",
            sayi: 0,
            adlar: [],
            kullaniciIdleri: [],
            eslesmeyenAdlar: [],
          },
        }),
        simdi,
      ).kayit,
    ).toBeNull();
  });
});

describe("haftalikKatilim (182)", () => {
  it("haftada gerçekleşen etkinliklerin katılan toplamı; gerçekleşmemiş hafta null", () => {
    const etkinlikler = [
      satir("a", "2026-12-08", "10:00", "12:00", {
        katilim: { katilan: 5, eslesmeyen: 0, katilanEkipleri: [] },
      }),
      satir("b", "2026-12-10", "10:00", "12:00", {
        katilim: { katilan: 7, eslesmeyen: 0, katilanEkipleri: [] },
      }),
      // Henüz gerçekleşmedi: sayılmaz.
      satir("c", "2026-12-22", "10:00", "12:00", {
        katilim: { katilan: 9, eslesmeyen: 0, katilanEkipleri: [] },
      }),
    ].map(ekranEtkinligi);
    const haftalar = haftalikKatilim(etkinlikler, tr("2026-12-17", "12:00"));
    expect(haftalar.map((h) => [h.etiket, h.katilan])).toEqual([
      ["07.12", 12],
      ["21.12", null],
    ]);
  });
});

describe("Etkinlikler V1 (z8r3fedvdj)", () => {
  const simdi = new Date("2026-12-20T12:00:00+03:00");
  const v1 = [
    satir("10", "2026-12-14", "10:00", "12:00", {
      tur: "program_gunu",
      kayit: { durum: "var", sayi: 0, adlar: [] } as never,
      katilim: { katilan: 3, eslesmeyen: 0, katilanEkipleri: ["1", "2", null] },
    }),
    satir("11", "2026-12-16", "14:00", "15:00", {
      tur: "toplanti",
      kayit: { durum: "var", sayi: 10, adlar: [] } as never,
      katilim: { katilan: 4, eslesmeyen: 0, katilanEkipleri: [] },
    }),
    satir("12", "2026-12-22", "10:00", "11:00", { tur: "ders" }),
    satir("13", "2026-11-30", "10:00", "11:00", { tur: "demo" }),
  ].map(ekranEtkinligi);

  it("kind koduyla sprint sayılır (program_gunu, demo)", () => {
    expect(v1.map((e) => e.turGrubu)).toEqual([
      "sprint",
      "toplanti",
      "ders",
      "sprint",
    ]);
    expect(ozetEtkinligi(v1[0], simdi).sprint).toBe(true);
    expect(ozetEtkinligi(v1[1], simdi).sprint).toBe(false);
  });

  it("ayın etkinlikleri yalnız o ay, sırayla", () => {
    expect(ayinEtkinlikleri(v1, "2026-12-01").map((e) => e.id)).toEqual([
      "10",
      "11",
      "12",
    ]);
    expect(ayinEtkinlikleri(v1, "2026-11-01").map((e) => e.id)).toEqual(["13"]);
  });

  it("haftanın etkinlikleri günüyle ve katılanıyla", () => {
    const h = haftaninEtkinlikleri(v1, "2026-12-20", simdi);
    expect(h.baslangic).toBe("2026-12-14");
    expect(h.bitis).toBe("2026-12-20");
    expect(h.satirlar).toEqual([
      {
        id: "10",
        ad: "Etkinlik 10",
        gunSirasi: 0,
        katilan: 3,
        durum: "gerceklesti",
      },
      {
        id: "11",
        ad: "Etkinlik 11",
        gunSirasi: 2,
        katilan: 4,
        durum: "gerceklesti",
      },
    ]);
  });

  it("tür katılımı dört tür: sprintte katılan, diğerlerinde oran mevcut hesaptan", () => {
    const t = turKatilimlari(ayinEtkinlikleri(v1, "2026-12-01"), simdi);
    expect(t.map((x) => x.grup.kod)).toEqual([
      "sprint",
      "toplanti",
      "ders",
      "diger",
    ]);
    expect(t[0].oran).toBeNull();
    expect(typeof t[0].sprintKatilan).toBe("number");
    expect(t[1]).toMatchObject({
      gerceklesenler: ["Etkinlik 11"],
      oran: 40,
      sprintKatilan: null,
    });
    expect(t[2]).toMatchObject({ gerceklesenler: [], oran: null });
  });
});
