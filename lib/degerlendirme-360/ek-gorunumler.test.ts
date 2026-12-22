import { describe, expect, it } from "vitest";

import { akranlariSay } from "./akran-esigi";
import {
  metinler,
  ozFarklari,
  rolSeviyeleri,
  yetkinlikPuanlari,
  type Adlar,
} from "./ek-gorunumler";

const D = "d0000000-0000-4000-8000-000000000001";
const ADLAR: Adlar = {
  kisi: (id) => ({ ali: "Ali", buse: "Buse" })[id] ?? id,
  yetkinlik: (id) => (id === "y1" ? "İletişim" : "Adsız yetkinlik"),
  rol: (t) =>
    ({ self: "Kendisi", teammate: "Ekip arkadaşı", mentor: "Mentor" })[t] ?? t,
};
// Ali'yi 1 akran, Buse'yi 3 akran değerlendirdi.
const SAYIM = akranlariSay(
  [
    ["ali", "a1"],
    ["buse", "a1"],
    ["buse", "a2"],
    ["buse", "a3"],
  ].map(([ratee, rater]) => ({
    period_id: D,
    rater_id: rater,
    ratee_id: ratee,
    rater_type: "teammate",
  })),
);

describe("role göre seviyeler (pizle_360_tur_v1)", () => {
  const satirlar = rolSeviyeleri(
    [
      {
        period_id: D,
        participant_id: "ali",
        competency_id: "y1",
        rater_type: "teammate",
        score: 3.5,
        level_label: "Yeterli",
      },
      {
        period_id: D,
        participant_id: "ali",
        competency_id: "y1",
        rater_type: "self",
        score: 4,
      },
      {
        period_id: D,
        participant_id: "ali",
        competency_id: "y1",
        rater_type: "mentor",
        score: 3,
      },
      {
        period_id: D,
        participant_id: "buse",
        competency_id: "y1",
        rater_type: "teammate",
        score: 4.2,
      },
    ],
    ADLAR,
    SAYIM,
  );

  it("eşik altında yalnız akran satırı boş; öz ve mentor görünür, satır düşmez", () => {
    expect(satirlar).toEqual([
      {
        katilimciId: "ali",
        katilimci: "Ali",
        yetkinlik: "İletişim",
        rol: "Ekip arkadaşı",
        puan: null,
        seviye: null,
        seviyeSirasi: null,
      },
      {
        katilimciId: "ali",
        katilimci: "Ali",
        yetkinlik: "İletişim",
        rol: "Kendisi",
        puan: 4,
        seviye: null,
        seviyeSirasi: null,
      },
      {
        katilimciId: "ali",
        katilimci: "Ali",
        yetkinlik: "İletişim",
        rol: "Mentor",
        puan: 3,
        seviye: null,
        seviyeSirasi: null,
      },
      {
        katilimciId: "buse",
        katilimci: "Buse",
        yetkinlik: "İletişim",
        rol: "Ekip arkadaşı",
        puan: 4.2,
        seviye: null,
        seviyeSirasi: null,
      },
    ]);
  });

  it("seviye 360 vermezse boş kalır (hesaplanmaz)", () => {
    expect(satirlar.every((s) => s.seviye === null)).toBe(true);
  });
});

describe("açık uçlu metinler (pizle_360_metin_v1)", () => {
  const satir = (ek: Record<string, unknown>) => ({
    period_id: D,
    ratee_id: "buse",
    rater_type: "teammate",
    competency_id: "y1",
    question_body: "Güçlü yönü?",
    text_answer: "Açık iletişim",
    ...ek,
  });

  it("peer_hidden akran metni boş; öz ve mentor metni görünür", () => {
    const sonuc = metinler(
      [
        satir({ peer_hidden: true }),
        satir({
          rater_type: "self",
          peer_hidden: false,
          text_answer: "Öz metin",
        }),
        satir({ rater_type: "mentor", text_answer: "Mentor metni" }),
      ],
      ADLAR,
      SAYIM,
    );
    expect(sonuc.map((s) => [s.rol, s.metin])).toEqual([
      ["Ekip arkadaşı", null],
      ["Kendisi", "Öz metin"],
      ["Mentor", "Mentor metni"],
    ]);
  });

  it("360 işaretlemese de akran sayısı 3'ten azsa akran metni boş", () => {
    const [s] = metinler(
      [satir({ ratee_id: "ali", peer_hidden: false })],
      ADLAR,
      SAYIM,
    );
    expect(s.metin).toBeNull();
  });

  it("3 akranlı katılımcının akran metni görünür; değerlendiren adı yok", () => {
    const [s] = metinler([satir({ peer_hidden: false })], ADLAR, SAYIM);
    expect(s).toEqual({
      katilimciId: "buse",
      katilimci: "Buse",
      rol: "Ekip arkadaşı",
      yetkinlik: "İletişim",
      soru: "Güçlü yönü?",
      metin: "Açık iletişim",
      gizli: false,
    });
  });
});

describe("öz değerlendirme farkı (pizle_360_oz_farki_v1)", () => {
  const satir = (ek: Record<string, unknown>) => ({
    period_id: D,
    participant_id: "buse",
    competency_id: "y1",
    self_score: 3,
    peer_score: 4,
    mentor_score: 4.5,
    comparison_score: 4.2,
    self_gap: -1.2,
    self_gap_label: "hidden_strength",
    peer_hidden: false,
    ...ek,
  });

  it("etiket ve fark görünür", () => {
    const [s] = ozFarklari([satir({})], ADLAR, SAYIM);
    expect(s).toMatchObject({
      akran: 4,
      fark: -1.2,
      etiket: "Gizli güç",
      gizli: false,
    });
  });

  it("peer_hidden ya da eşik altı: akran, karşılaştırma, fark ve etiket boş; öz ve mentor görünür", () => {
    for (const ek of [{ peer_hidden: true }, { participant_id: "ali" }]) {
      const [s] = ozFarklari([satir(ek)], ADLAR, SAYIM);
      expect(s).toMatchObject({
        oz: 3,
        mentor: 4.5,
        akran: null,
        karsilastirma: null,
        fark: null,
        etiket: null,
        gizli: true,
      });
    }
  });

  it("kör nokta etiketi", () => {
    const [s] = ozFarklari(
      [satir({ self_gap_label: "blind_spot" })],
      ADLAR,
      SAYIM,
    );
    expect(s.etiket).toBe("Kör nokta");
  });
});

describe("kim kime yetkinlik puanları (eşik yok)", () => {
  it("adlara çevrilir, eşik uygulanmaz", () => {
    expect(
      yetkinlikPuanlari(
        [{ competency_id: "y1", score: 3.5, answer_count: 2 }],
        ADLAR,
      ),
    ).toEqual([{ yetkinlik: "İletişim", puan: 3.5, yanitSayisi: 2 }]);
    expect(yetkinlikPuanlari(undefined, ADLAR)).toEqual([]);
  });
});
