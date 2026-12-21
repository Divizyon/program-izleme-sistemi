import { describe, expect, it } from "vitest";

import { VERI_YOK } from "@/lib/kaynak-uyarisi";

import {
  aylikRaporIcerigi,
  AYLIK_GOSTERGELER,
  disariAlinabilir,
  EN_AZ_BIR_GOSTERGE,
  gostergeListesi,
  sayiMetni,
  secimiDegistir,
  tumKodlar,
  type GostergeTanimi,
} from "./gostergeler";

describe("gostergeListesi · E9-T02", () => {
  it("devam oranı ad, değer ve birimle Katılım grubunda", () => {
    expect(
      gostergeListesi([AYLIK_GOSTERGELER[0]], {
        devam_orani: { durum: "var", deger: sayiMetni("yuzde", (4 / 6) * 100) },
      }),
    ).toEqual([
      {
        grup: "katilim",
        ad: "Katılım",
        gostergeler: [
          {
            kod: "devam_orani",
            ad: "Devam oranı",
            okuma: { durum: "var", deger: "%66,7" },
            deger: "%66,7",
            birim: "%",
            aciklama: null,
            degisim: null,
          },
        ],
      },
    ]);
  });

  it("veri gelmeyen gösterge ortak 'Veri yok' metniyle; 0 ya da boş değil", () => {
    const [grup] = gostergeListesi(AYLIK_GOSTERGELER, {
      devam_orani: { durum: "yok" },
    });
    expect(grup.gostergeler[0]).toMatchObject({
      deger: VERI_YOK,
      okuma: { durum: "yok" },
    });
    // Değeri hiç okunmamış gösterge de "Veri yok".
    expect(gostergeListesi(AYLIK_GOSTERGELER, {})[0].gostergeler[0].deger).toBe(
      VERI_YOK,
    );
  });

  it("yeni gösterge yalnız tanım listesine eklenerek gruplanıyor; sıra grup sırası, boş grup yok", () => {
    const tanimlar: GostergeTanimi[] = [
      { kod: "urun", ad: "Ürün sayısı", grup: "uretim", birim: "adet" },
      AYLIK_GOSTERGELER[0],
      {
        kod: "plan",
        ad: "Plan karşılama",
        grup: "program_ilerlemesi",
        birim: "yuzde",
      },
    ];
    const liste = gostergeListesi(tanimlar, {
      urun: { durum: "var", deger: sayiMetni("adet", 1200) },
      devam_orani: { durum: "var", deger: "%80,0" },
    });
    expect(liste.map((g) => g.ad)).toEqual([
      "Katılım",
      "Üretim",
      "Program İlerlemesi",
    ]);
    expect(liste[1].gostergeler[0]).toMatchObject({
      deger: "1.200",
      birim: "adet",
    });
    expect(liste[2].gostergeler[0].deger).toBe(VERI_YOK);
    expect(tumKodlar(liste)).toEqual(["devam_orani", "urun", "plan"]);
  });
});

describe("seçim · AC-3, AC-4", () => {
  const hepsi = new Set(["devam_orani", "urun"]);

  it("kutu kaldırılıp yeniden işaretlenebiliyor; önceki seçim değişmiyor", () => {
    const kaldirildi = secimiDegistir(hepsi, "urun", false);
    expect([...kaldirildi]).toEqual(["devam_orani"]);
    expect([...secimiDegistir(kaldirildi, "urun", true)].sort()).toEqual([
      "devam_orani",
      "urun",
    ]);
    expect(hepsi.size).toBe(2);
  });

  it("hiç gösterge seçili değilse Dışarı al pasif", () => {
    expect(disariAlinabilir(hepsi)).toBe(true);
    expect(disariAlinabilir(new Set())).toBe(false);
    expect(EN_AZ_BIR_GOSTERGE).toBe("En az bir gösterge seçin");
  });
});

describe("aylikRaporIcerigi (E9-T02 → E9-T05)", () => {
  it("yalnız seçili göstergeler gider; veri yoksa değer boş, kaynak grup adı", () => {
    const gruplar = gostergeListesi(AYLIK_GOSTERGELER, {
      devam_orani: { durum: "var", deger: "%80,0" },
    });
    const kodlar = tumKodlar(gruplar);
    const icerik = aylikRaporIcerigi("2026-11", gruplar, new Set(kodlar));
    expect(icerik.tur).toBe("aylik");
    expect(icerik.ay).toBe("2026-11");
    expect(icerik.gostergeler[0]).toEqual({
      ad: "Devam oranı",
      deger: "%80,0",
      birim: "%",
      kaynak: "Katılım",
      aciklama: "",
      degisim: "",
    });
    expect(
      aylikRaporIcerigi("2026-11", gruplar, new Set()).gostergeler,
    ).toEqual([]);
  });
});
