import { describe, expect, it } from "vitest";

import { akranlariSay, type IliskiOzeti } from "./akran-esigi";
import {
  SONUC_YOK,
  VERI_YOK,
  donemSonuclari,
  genelSatirAdi,
  puanMetni,
  sayiMetni,
  sonucBloklariniKur,
  type SonucGirdisi,
  type TurGirdisi,
} from "./donem-sonuclari";

// Örnek veri: Sprint 3'te iki ekip dönemi (d1 Kuzey, d2 Güney), iki yetkinlik
// (1 İletişim, 2 Takım çalışması). Ali ve Ayşe Kuzey'de, Can Güney'de.
// Can'ın 2 akranı var (eşik altı): akran puanı ve genel dönem puanı boş.
// Doğu ekibi değerlendirmeye katıldı ama sonucu yok (yalnızca tamamlanma oranı).

function akranlar(donem: string, kisi: string, sayi: number): IliskiOzeti[] {
  return Array.from({ length: sayi }, (_, i) => ({
    period_id: donem,
    rater_id: `${kisi}-akran-${i}`,
    ratee_id: kisi,
    rater_type: "teammate",
  }));
}
const AKRAN_SAYIMI = akranlariSay([
  ...akranlar("d1", "ali", 3),
  ...akranlar("d1", "ayse", 4),
  ...akranlar("d2", "can", 2),
]);

const seviye = (
  donem: string,
  ekip: string,
  kisi: string | undefined,
  yetkinlik: number,
  puan: number,
): SonucGirdisi => ({
  period_id: donem,
  team_name: ekip,
  participant_id: kisi,
  competency_id: yetkinlik,
  competency_name: yetkinlik === 1 ? "İletişim" : "Takım çalışması",
  indicator: "level",
  ...(kisi ? { competency_score: puan } : { team_competency_score: puan }),
});

const SONUCLAR: SonucGirdisi[] = [
  seviye("d1", "Kuzey", "ali", 1, 4),
  seviye("d1", "Kuzey", "ayse", 1, 3),
  seviye("d1", "Kuzey", "ali", 2, 5),
  // Ayşe'nin Takım çalışması puanı yok (veri yok, ortalamaya ve sayıya girmez).
  seviye("d1", "Kuzey", undefined, 1, 3.5),
  seviye("d1", "Kuzey", undefined, 2, 5),
  seviye("d2", "Güney", "can", 1, 2),
  seviye("d2", "Güney", undefined, 1, 2),
  {
    period_id: "d1",
    team_name: "Kuzey",
    participant_id: "ali",
    indicator: "score",
    self_score: 4,
    teammate_score: 3,
    mentor_score: 5,
    overall_score: 4,
  },
  {
    period_id: "d1",
    team_name: "Kuzey",
    participant_id: "ayse",
    indicator: "score",
    self_score: 2,
    teammate_score: 4,
    overall_score: 3,
  },
  {
    period_id: "d2",
    team_name: "Güney",
    participant_id: "can",
    indicator: "score",
    self_score: 3,
    mentor_score: 4,
    // Eşik altı: 360 akran ve genel puanı boş verir.
  },
  { period_id: "d3", team_name: "Doğu", indicator: "completion_rate" },
];

const TURLER: TurGirdisi[] = [
  {
    period_id: "d1",
    participant_id: "ali",
    competency_id: 1,
    rater_type: "self",
    score: 4,
  },
  {
    period_id: "d1",
    participant_id: "ayse",
    competency_id: 1,
    rater_type: "self",
    score: 2,
  },
  {
    period_id: "d1",
    participant_id: "ali",
    competency_id: 1,
    rater_type: "teammate",
    score: 3,
  },
  {
    period_id: "d1",
    participant_id: "ayse",
    competency_id: 1,
    rater_type: "teammate",
    score: 5,
  },
  {
    period_id: "d1",
    participant_id: "ali",
    competency_id: 1,
    rater_type: "mentor",
    score: 5,
  },
  {
    period_id: "d2",
    participant_id: "can",
    competency_id: 1,
    rater_type: "self",
    score: 3,
  },
  // Eşik altı akran satırı: 360 puanı boş verir.
  {
    period_id: "d2",
    participant_id: "can",
    competency_id: 1,
    rater_type: "teammate",
  },
  // Program yürütücüsü ve tanınmayan tür ortalamaya girmez.
  {
    period_id: "d2",
    participant_id: "can",
    competency_id: 1,
    rater_type: "member_to_mentor",
    score: 1,
  },
];

const DONEMLER = [
  {
    period_id: "d1",
    team_name: "Kuzey",
    sprint_average_score: 3.8,
    scored_count: 2,
  },
  { period_id: "d2", team_name: "Güney" },
];

const bloklar = sonucBloklariniKur(SONUCLAR, TURLER, DONEMLER, AKRAN_SAYIMI);
const sonuc = donemSonuclari([...bloklar.values()]);
const yetkinlik = (ad: string) =>
  sonuc.program.yetkinlikler.find((y) => y.ad === ad)!;
const ekip = (ad: string) => sonuc.ekipler.find((e) => e.ekip === ad)!;

describe("program sonucu (US-5.1.2)", () => {
  it("her yetkinlikte geçerli katılımcı sonuçlarının ortalaması ve sayısı", () => {
    // İletişim: Ali 4, Ayşe 3, Can 2 → 3; Takım çalışması: yalnızca Ali 5.
    expect(yetkinlik("İletişim").turler.toplam).toEqual({ deger: 3, sayi: 3 });
    expect(yetkinlik("Takım çalışması").turler.toplam).toEqual({
      deger: 5,
      sayi: 1,
    });
  });

  it("genel dönem puanı ayrı değer; eşik altı katılımcı girmez", () => {
    // Ali 4, Ayşe 3; Can eşik altı → (4 + 3) / 2.
    expect(sonuc.program.genel.toplam).toEqual({ deger: 3.5, sayi: 2 });
  });

  it("eşik altı katılımcı akranda girmez, diğer türlerde girer", () => {
    expect(sonuc.program.genel.teammate).toEqual({ deger: 3.5, sayi: 2 });
    expect(sonuc.program.genel.self).toEqual({ deger: 3, sayi: 3 });
    expect(sonuc.program.genel.mentor).toEqual({ deger: 4.5, sayi: 2 });
  });

  it("türe göre yetkinlik sonucu (US-5.1.4)", () => {
    const t = yetkinlik("İletişim").turler;
    expect(t.self).toEqual({ deger: 3, sayi: 3 });
    expect(t.teammate).toEqual({ deger: 4, sayi: 2 });
    expect(t.mentor).toEqual({ deger: 5, sayi: 1 });
  });

  it("verisi gelmeyen tür 'veri yok' (0 değil)", () => {
    expect(yetkinlik("İletişim").turler.program_team).toEqual({
      deger: null,
      sayi: 0,
    });
    expect(sonuc.program.genel.program_team).toEqual({ deger: null, sayi: 0 });
    expect(yetkinlik("Takım çalışması").turler.self.deger).toBeNull();
  });
});

describe("ekip sonucu (US-5.1.3)", () => {
  it("dönemde değerlendirmeye katılan bütün ekipler, sonucu olmayan dahil", () => {
    expect(sonuc.ekipler.map((e) => [e.ekip, e.sonucVar])).toEqual([
      ["Doğu", false],
      ["Güney", true],
      ["Kuzey", true],
    ]);
    expect(SONUC_YOK).toBe("sonuç yok");
  });

  it("yetkinlik bazlı ekip ortalaması 360'tan; sayı puanı olan üye sayısı", () => {
    const kuzey = ekip("Kuzey").yetkinlikler;
    expect(kuzey.find((y) => y.ad === "İletişim")!.turler.toplam).toEqual({
      deger: 3.5,
      sayi: 2,
    });
    expect(
      kuzey.find((y) => y.ad === "Takım çalışması")!.turler.toplam,
    ).toEqual({ deger: 5, sayi: 1 });
  });

  it("ekipte verisi olmayan yetkinlik 'veri yok'", () => {
    const guney = ekip("Güney").yetkinlikler;
    expect(
      guney.find((y) => y.ad === "Takım çalışması")!.turler.toplam,
    ).toEqual({ deger: null, sayi: 0 });
  });

  it("genel dönem puanına dayalı ekip ortalaması 360'tan (pizle_360_donem_v1)", () => {
    // 360'ın değeri katılımcılardan hesaplanan (4) değil: 3,8 ve 2 puanlı üye.
    expect(ekip("Kuzey").genel.toplam).toEqual({ deger: 3.8, sayi: 2 });
    // Güney'de 360 ortalama vermedi: hesaplanmaz, "veri yok".
    expect(ekip("Güney").genel.toplam).toEqual({ deger: null, sayi: 0 });
  });

  it("türe göre ekip sonucu 360'tan gelmiyor: 'veri yok' (hesaplanmaz)", () => {
    expect(ekip("Kuzey").genel.self).toEqual({ deger: null, sayi: 0 });
    expect(
      ekip("Kuzey").yetkinlikler.find((y) => y.ad === "İletişim")!.turler.self,
    ).toEqual({ deger: null, sayi: 0 });
  });

  it("yalnızca 360'ın dönem görünümünde olan ekip de listelenir", () => {
    const b = sonucBloklariniKur(
      [],
      [],
      [
        {
          period_id: "d9",
          team_name: "Batı",
          sprint_average_score: 4,
          scored_count: 5,
        },
      ],
      AKRAN_SAYIMI,
    );
    const s = donemSonuclari([...b.values()]);
    expect(s.ekipler).toEqual([
      expect.objectContaining({ ekip: "Batı", sonucVar: true }),
    ]);
    expect(s.ekipler[0].genel.toplam).toEqual({ deger: 4, sayi: 5 });
  });

  // QA (Fatmagül, 13 Aralık): Seed Sprint 2 ve 3'te kartta "Adsız yetkinlik"
  // yazıyordu; dönemin satırlarında ad yoktu, öteki tablolar adı başka
  // dönemin satırından buluyordu.
  describe("yetkinlik adı", () => {
    const yalnizTurPuani = (adlar?: ReadonlyMap<string, string>) =>
      sonucBloklariniKur(
        [
          {
            period_id: "d5",
            team_name: "Kuzey",
            participant_id: "ali",
            indicator: "score",
            self_score: 4,
          },
        ],
        [
          {
            period_id: "d5",
            participant_id: "ali",
            competency_id: 7,
            rater_type: "self",
            score: 4,
          },
        ],
        [],
        AKRAN_SAYIMI,
        adlar,
      );

    it("dönemde yoksa bilinen adlardan gelir", () => {
      const b = yalnizTurPuani(new Map([["7", "Seed: İletişim"]]));
      const s = donemSonuclari([...b.values()]);
      expect(s.program.yetkinlikler.map((y) => y.ad)).toEqual([
        "Seed: İletişim",
      ]);
    });

    it("dönemin kendi adı önce gelir", () => {
      const b = sonucBloklariniKur(
        SONUCLAR,
        TURLER,
        DONEMLER,
        AKRAN_SAYIMI,
        new Map([["1", "Başka ad"]]),
      );
      expect(b.get("d1")!.yetkinlikAdlari["1"]).toBe("İletişim");
    });

    it("hiçbir yerde yoksa 'Adsız yetkinlik'", () => {
      const s = donemSonuclari([...yalnizTurPuani().values()]);
      expect(s.program.yetkinlikler.map((y) => y.ad)).toEqual([
        "Adsız yetkinlik",
      ]);
    });
  });
});

describe("seçim ve gizlilik", () => {
  it("yalnızca seçilen dönemlerin blokları birleştirilir", () => {
    const yalnizD2 = donemSonuclari([bloklar.get("d2")!]);
    expect(yalnizD2.ekipler.map((e) => e.ekip)).toEqual(["Güney"]);
    expect(yalnizD2.program.yetkinlikler[0].turler.toplam).toEqual({
      deger: 2,
      sayi: 1,
    });
  });

  it("bloklarda katılımcı kimliği ve tek tek puan yok", () => {
    const metin = JSON.stringify([...bloklar.values()]);
    for (const kisi of ["ali", "ayse", "can"]) {
      expect(metin).not.toContain(kisi);
    }
  });

  it("dönem yoksa boş", () => {
    expect(donemSonuclari([])).toEqual({
      program: {
        yetkinlikler: [],
        genel: expect.any(Object),
      },
      ekipler: [],
    });
  });
});

describe("gösterim", () => {
  it("puan ölçekle, değer yoksa 'veri yok'", () => {
    expect(puanMetni(3.5)).toBe("3,5 / 5");
    expect(puanMetni(4)).toBe("4 / 5");
    expect(puanMetni(10 / 3)).toBe("3,3 / 5");
    expect(puanMetni(3.39)).toBe("3,4 / 5");
    expect(puanMetni(null)).toBe(VERI_YOK);
    expect(puanMetni(0)).toBe("0 / 5");
  });

  it("genel dönem puanı satırı seçili türü yazar", () => {
    expect(genelSatirAdi("toplam")).toBe("Genel dönem puanı");
    expect(genelSatirAdi("teammate")).toBe(
      "Genel dönem puanı · Akran (ekip arkadaşı)",
    );
  });

  it("katılımcı sayısı; sıfırsa yazılmaz", () => {
    expect(sayiMetni({ deger: 3, sayi: 3 })).toBe("3 katılımcı");
    expect(sayiMetni({ deger: null, sayi: 0 })).toBeNull();
  });
});
