import { describe, expect, it } from "vitest";

import { akranlariSay } from "./akran-esigi";
import type { DonemSecenegi } from "./donem-secimi";
import {
  karsilastirmaGirdisiKur,
  type KarsilastirmaSonucSatiri,
} from "./karsilastirma-girdisi";

const secenek = (anahtar: string, donemIdleri: string[]): DonemSecenegi => ({
  anahtar,
  ad: anahtar.toUpperCase(),
  baslangic: null,
  bitis: null,
  donemIdleri,
  yayimTarihi: null,
});

// İki sprint; S2'de iki ekip dönemi (p2a, p2b), S1'de bir (p1). s0'ın puanı yok.
const SECENEKLER = [
  secenek("s2", ["p2a", "p2b"]),
  secenek("s1", ["p1"]),
  secenek("s0", ["p0"]),
];

const seviye = (
  ek: Partial<KarsilastirmaSonucSatiri> & { period_id: string },
): KarsilastirmaSonucSatiri => ({
  team_name: "Kuzey",
  indicator: "level",
  level_label: "Gelişiyor",
  competency_id: 7,
  ...ek,
});

const ADLAR: Record<string, string> = { ali: "Ali Kaya", ece: "Ece Şahin" };

function kur(ek: Partial<Parameters<typeof karsilastirmaGirdisiKur>[0]> = {}) {
  return karsilastirmaGirdisiKur({
    sonuclar: [
      seviye({ period_id: "p1", participant_id: "ali", competency_score: 3 }),
      seviye({
        period_id: "p2a",
        participant_id: "ali",
        competency_score: 3.5,
      }),
      // Ece S2'de Güney'de; Toplam puanı boş, akranı eşik altında.
      seviye({ period_id: "p2b", team_name: "Güney", participant_id: "ece" }),
      {
        period_id: "p2b",
        team_name: "Güney",
        participant_id: "ece",
        indicator: "score",
      },
      // 360 ekip ortalaması.
      seviye({ period_id: "p1", team_competency_score: 2.6 }),
      seviye({ period_id: "p2a", team_competency_score: 2.9 }),
    ],
    turler: [
      {
        period_id: "p1",
        participant_id: "ali",
        competency_id: 7,
        rater_type: "self",
        score: 4,
      },
      {
        period_id: "p2a",
        participant_id: "ali",
        competency_id: 7,
        rater_type: "teammate",
        score: 3.2,
      },
      // Eşleşmeyen tür ve ekibi bilinmeyen kişi alınmaz.
      {
        period_id: "p1",
        participant_id: "ali",
        competency_id: 7,
        rater_type: "x",
        score: 1,
      },
      {
        period_id: "p1",
        participant_id: "yok",
        competency_id: 7,
        rater_type: "self",
        score: 1,
      },
    ],
    secenekler: SECENEKLER,
    akranSayimi: akranlariSay([]),
    kisiAdi: (id) => ADLAR[id] ?? id,
    yetkinlikAdi: (id) => (id === "7" ? "İletişim" : id),
    ...ek,
  });
}

describe("karşılaştırma girdisi (E5-T04)", () => {
  const v = kur();

  it("ekip dönemleri sprint seçeneğinde birleşir; puanı olmayan seçenek yok", () => {
    expect(v.secenekler).toEqual([
      { anahtar: "s2", ad: "S2" },
      { anahtar: "s1", ad: "S1" },
    ]);
  });

  it("Toplam puanı seviye satırından, türler tür görünümünden", () => {
    expect(
      v.kayitlar
        .filter((k) => k.katilimciId === "ali")
        .map((k) => [k.donem, k.degerlendirici, k.puan]),
    ).toEqual([
      ["s1", "genel", 3],
      ["s2", "genel", 3.5],
      ["s1", "oz", 4],
      ["s2", "akran", 3.2],
    ]);
    expect(v.kayitlar[0]).toMatchObject({
      katilimciAdi: "Ali Kaya",
      ekip: "Kuzey",
      yetkinlik: "İletişim",
      akranEsigiAltinda: false,
    });
  });

  it("eşik altındaki kişide boş Toplam ve gelmeyen akran puanı 'eşik altında'", () => {
    const ece = v.kayitlar.filter((k) => k.katilimciId === "ece");
    expect(
      ece.map((k) => [k.degerlendirici, k.ekip, k.puan, k.akranEsigiAltinda]),
    ).toEqual([
      ["genel", "Güney", null, true],
      ["akran", "Güney", null, true],
    ]);
  });

  it("ekip değeri 360'ın ekip ortalaması", () => {
    expect(v.ekipPuanlari).toEqual([
      { donem: "s1", ekip: "Kuzey", yetkinlik: "İletişim", puan: 2.6 },
      { donem: "s2", ekip: "Kuzey", yetkinlik: "İletişim", puan: 2.9 },
    ]);
  });

  it("akran puanı dolu gelen kişi eşik altında sayılmaz", () => {
    expect(
      v.kayitlar.find(
        (k) => k.katilimciId === "ali" && k.degerlendirici === "akran",
      ),
    ).toMatchObject({ puan: 3.2, akranEsigiAltinda: false });
  });
});
