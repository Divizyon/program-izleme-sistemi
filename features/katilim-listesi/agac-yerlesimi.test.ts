import { describe, expect, it } from "vitest";

import {
  agacOlcegi,
  gorunurAraligi,
  agacYerlesimi,
  baglantiEgrisi,
  ekipKenarlari,
  EKIP_UST_PAYI,
  EKIP_YUKSEKLIK,
  EKIP_X,
  KART_KENAR,
  kartKonumu,
  KART_YUKSEKLIK,
  KISI_YUKSEKLIK,
  merkezBaglantisi,
  MERKEZ_X,
  TABAN_YUKSEKLIK,
} from "./agac-yerlesimi";

describe("ağaç yerleşimi (tasarım ölçüleri)", () => {
  it("dört ekip, dal kapalı: tabanda 700 px, merkez 370; ekipler 130 px aralıkla ortalı", () => {
    const y = agacYerlesimi(4, null);
    expect(y.yukseklik).toBe(TABAN_YUKSEKLIK);
    expect(y.merkezY).toBe(370);
    expect(y.ekipOrta).toEqual([175, 305, 435, 565]);
    expect(y.kisiUst).toEqual([]);
    expect(y.kartUst).toBeNull();
  });

  it("14 kişi: 640/14 px aralık (en çok 46), merkeze ortalı; satır yüksekliği 36", () => {
    const y = agacYerlesimi(4, {
      ekipSirasi: 0,
      kisiSayisi: 14,
      kartSirasi: null,
    });
    expect(y.kisiUst).toHaveLength(14);
    expect(y.kisiUst[1] - y.kisiUst[0]).toBeCloseTo(640 / 14, 6);
    const orta = (y.kisiUst[0] + y.kisiUst[13] + KISI_YUKSEKLIK) / 2;
    expect(orta).toBeCloseTo(y.merkezY, 6);
  });

  it("11 squad + 12 kişide ilk satır yukarıda; 4 squad + 14 kişide tasarımla aynı; 40 kişide ilk satır kenarda", () => {
    const cok = agacYerlesimi(11, {
      ekipSirasi: 0,
      kisiSayisi: 12,
      kartSirasi: null,
    });
    expect(cok.kisiUst[0]).toBeLessThanOrEqual(100);
    // Squad kartları yine merkeze göre (değişmedi).
    expect(cok.merkezY).toBeGreaterThan(370);
    const dort = agacYerlesimi(4, {
      ekipSirasi: 0,
      kisiSayisi: 14,
      kartSirasi: null,
    });
    expect(dort.merkezY).toBe(370);
    expect(dort.kisiUst[0]).toBeCloseTo(370 - (13 * (640 / 14)) / 2 - 18, 6);
    const kirk = agacYerlesimi(2, {
      ekipSirasi: 0,
      kisiSayisi: 40,
      kartSirasi: null,
    });
    expect(kirk.kisiUst[0]).toBe(32);
    // Satırlar tuvalin içinde, altta fazladan boşluk yok.
    expect(kirk.kisiUst[39] + 36 + 32).toBeLessThanOrEqual(kirk.yukseklik);
  });

  it("çok squad: satırlar seçili squad kartının hizasında açılır", () => {
    const ilk = agacYerlesimi(11, {
      ekipSirasi: 0,
      kisiSayisi: 12,
      kartSirasi: null,
    });
    expect(ilk.kisiUst[0]).toBeLessThanOrEqual(100);
    const onuncu = agacYerlesimi(11, {
      ekipSirasi: 9,
      kisiSayisi: 3,
      kartSirasi: null,
    });
    const orta = (onuncu.kisiUst[0] + onuncu.kisiUst[2] + KISI_YUKSEKLIK) / 2;
    expect(orta).toBeCloseTo(onuncu.ekipOrta[9], 6);
    // Satırlar tuvalin içinde; üstte kenardan yukarı çıkmaz.
    expect(onuncu.kisiUst[0]).toBeGreaterThanOrEqual(0);
    expect(onuncu.kisiUst[2] + KISI_YUKSEKLIK).toBeLessThanOrEqual(
      onuncu.yukseklik,
    );
    // Alttaki squad'da çok kişi: sütun aşağı uzar, tuval uzar, yukarı itilmez.
    const cok = agacYerlesimi(11, {
      ekipSirasi: 10,
      kisiSayisi: 30,
      kartSirasi: null,
    });
    expect(cok.kisiUst[29] + KISI_YUKSEKLIK).toBeLessThanOrEqual(cok.yukseklik);
    expect(cok.kisiUst[0]).toBeGreaterThanOrEqual(32);
    // Kişi kartı tuvalin içinde kalır.
    const kart = agacYerlesimi(11, {
      ekipSirasi: 10,
      kisiSayisi: 3,
      kartSirasi: 2,
    });
    expect(kart.kartUst! + KART_YUKSEKLIK).toBeLessThanOrEqual(kart.yukseklik);
    // 4 squad'da seçili sıra konumu değiştirmez (tasarımla aynı).
    const a = agacYerlesimi(4, {
      ekipSirasi: 0,
      kisiSayisi: 14,
      kartSirasi: null,
    });
    const b = agacYerlesimi(4, {
      ekipSirasi: 3,
      kisiSayisi: 14,
      kartSirasi: null,
    });
    expect(a.kisiUst).toEqual(b.kisiUst);
  });

  it("çok kişi: aralık satır yüksekliğinin altına inmez, tuval uzar, satır taşmaz", () => {
    const y = agacYerlesimi(2, {
      ekipSirasi: 0,
      kisiSayisi: 40,
      kartSirasi: null,
    });
    expect(y.kisiUst[1] - y.kisiUst[0]).toBeGreaterThanOrEqual(
      KISI_YUKSEKLIK + 2,
    );
    expect(y.yukseklik).toBeGreaterThan(TABAN_YUKSEKLIK);
    expect(y.kisiUst[0]).toBeGreaterThanOrEqual(0);
    expect(y.kisiUst[39] + KISI_YUKSEKLIK).toBeLessThanOrEqual(y.yukseklik);
  });

  it("çok ekip: ilk kart filtre çubuğunun altında kalmaz, dört ekipte yerleşim değişmez", () => {
    const on = agacYerlesimi(11, null);
    expect(on.ekipOrta[0] - EKIP_YUKSEKLIK / 2).toBeGreaterThanOrEqual(
      EKIP_UST_PAYI,
    );
    expect(agacYerlesimi(4, null).merkezY).toBe(370);
  });

  it("çok ekip: kartlar üst üste binmez", () => {
    const y = agacYerlesimi(12, null);
    for (let i = 1; i < y.ekipOrta.length; i++)
      expect(y.ekipOrta[i] - y.ekipOrta[i - 1]).toBeGreaterThanOrEqual(76);
    expect(y.ekipOrta[0]).toBeGreaterThan(0);
    expect(y.ekipOrta[11] + 38).toBeLessThanOrEqual(y.yukseklik);
  });

  it("kişi kartı tasarımdaki gibi satırların üstünde açılır: satırlar yerinde kalır, kart satıra ortalanır ve tuvalin içinde kalır", () => {
    const kapali = agacYerlesimi(4, {
      ekipSirasi: 0,
      kisiSayisi: 14,
      kartSirasi: null,
    });
    for (const sira of [0, 5, 13]) {
      const acik = agacYerlesimi(4, {
        ekipSirasi: 0,
        kisiSayisi: 14,
        kartSirasi: sira,
      });
      // Satırlar ve tuval kart yüzünden değişmez.
      expect(acik.kisiUst).toEqual(kapali.kisiUst);
      expect(acik.yukseklik).toBe(kapali.yukseklik);
      const ust = acik.kartUst!;
      expect(ust).toBeGreaterThanOrEqual(KART_KENAR);
      expect(ust + KART_YUKSEKLIK).toBeLessThanOrEqual(
        acik.yukseklik - KART_KENAR,
      );
    }
    // Ortadaki satırda kart satırın ortasına hizalı.
    const orta = agacYerlesimi(4, {
      ekipSirasi: 0,
      kisiSayisi: 14,
      kartSirasi: 6,
    });
    expect(orta.kartUst! + KART_YUKSEKLIK / 2).toBeCloseTo(
      orta.kisiUst[6] + KISI_YUKSEKLIK / 2,
      6,
    );
    // Kenar satırlarında kart tuvale yaslanır.
    expect(kartKonumu(0, 700)).toBe(KART_KENAR);
    expect(kartKonumu(690, 700)).toBe(700 - KART_YUKSEKLIK - KART_KENAR);
  });

  it("seçili ekip sağa kayıp büyür, ötekiler sola kayıp küçülür", () => {
    expect(ekipKenarlari(true)).toEqual({
      sol: EKIP_X + 36,
      sag: EKIP_X + 36 + 236 * 1.1,
    });
    expect(ekipKenarlari(false).sol).toBe(EKIP_X - 24);
    expect(ekipKenarlari(false).sag).toBeCloseTo(EKIP_X - 24 + 236 * 0.9, 6);
  });

  it("kişi bağlantısı iki noktayı yatay teğetle birleştirir", () => {
    expect(baglantiEgrisi(0, 10, 100, 50)).toBe("M0,10 C55,10 45,50 100,50");
  });

  it("merkez bağlantısı dairenin kenarından başlar ve ekibin kenarında biter", () => {
    const d = merkezBaglantisi(370, 370, 220);
    expect(d.startsWith(`M${MERKEZ_X + 80},370`)).toBe(true);
    expect(d.endsWith("220,370")).toBe(true);
  });

  it("tuval ölçeği: iki yanda 16 px boşluk bırakacak şekilde orantılı küçülür, geniş kutuda 1", () => {
    expect(agacOlcegi(1201)).toBeCloseTo(1169 / 1212, 6);
    expect(agacOlcegi(1105)).toBeCloseTo(1073 / 1212, 6);
    expect(agacOlcegi(1031)).toBeCloseTo(999 / 1212, 6);
    // Ölçekli tuval + iki yan boşluk kutuya tam sığar: sağda 16 px kalır.
    for (const kutu of [1031, 1105, 1201])
      expect(1212 * agacOlcegi(kutu) + 32).toBeCloseTo(kutu, 6);
    expect(agacOlcegi(1244)).toBe(1);
    expect(agacOlcegi(1600)).toBe(1);
    // Ölçülemeyen genişlikte (ilk çizim, 0) ölçek 1.
    expect(agacOlcegi(0)).toBe(1);
    expect(agacOlcegi(Number.NaN)).toBe(1);
  });

  describe("görünür alan (seçim anında ölçülür)", () => {
    const sec = (sira: number, kisi: number, kart: number | null = null) => ({
      ekipSirasi: sira,
      kisiSayisi: kisi,
      kartSirasi: kart,
    });

    it("tarayıcı koordinatını tuval koordinatına çevirir (üst bar ve pay düşülür, ölçekle bölünür)", () => {
      // Tuval pencerenin 300 px üstünde başlıyor (sayfa aşağı kaydırılmış), üst bar yok.
      expect(gorunurAraligi(-300, 900, 0, 1)).toEqual({ ust: 316, alt: 1184 });
      // Üst bar 68 px görünüyorsa üst sınır onun altından başlar; ölçek 0.5.
      expect(gorunurAraligi(0, 800, 68, 0.5)).toEqual({ ust: 168, alt: 1568 });
      // Üst bar kaydırılıp çıkmışsa (negatif alt kenar) 0 sayılır.
      expect(gorunurAraligi(-100, 800, -40, 1).ust).toBe(116);
    });

    it("satırların ortası görünür aralığın ortasına eşit (kişi azsa)", () => {
      const aralik = { ust: 400, alt: 900 };
      for (const sira of [0, 5, 10]) {
        const y = agacYerlesimi(11, sec(sira, 6), aralik);
        const orta = (y.kisiUst[0] + y.kisiUst[5] + KISI_YUKSEKLIK) / 2;
        expect(orta).toBeCloseTo(650, 6);
        expect(y.kisiUst[0]).toBeGreaterThanOrEqual(aralik.ust);
        expect(y.kisiUst[5] + KISI_YUKSEKLIK).toBeLessThanOrEqual(aralik.alt);
      }
    });

    it("aralık tuvalin altını aşarsa satırlar tuval içinde kalır (kesişimde ortalanır)", () => {
      const y = agacYerlesimi(11, sec(10, 6), { ust: 600, alt: 3000 });
      expect(y.kisiUst[5] + KISI_YUKSEKLIK).toBeLessThanOrEqual(y.yukseklik);
      expect(y.kisiUst[0]).toBeGreaterThanOrEqual(600);
    });

    it("aralık tuvalin üstünü aşarsa satırlar kenardan yukarı çıkmaz", () => {
      const y = agacYerlesimi(11, sec(0, 5), { ust: -500, alt: 100 });
      expect(y.kisiUst[0]).toBeGreaterThanOrEqual(32);
    });

    it("sütun aralıktan uzunsa ilk satır aralığın üstünden başlar", () => {
      const aralik = { ust: 500, alt: 700 };
      const y = agacYerlesimi(11, sec(5, 20), aralik);
      expect(y.kisiUst[0]).toBeCloseTo(aralik.ust, 6);
    });

    it("kişi kartı da görünür aralıkta kalır", () => {
      const aralik = { ust: 600, alt: 1100 };
      const y = agacYerlesimi(11, sec(10, 10, 9), aralik);
      expect(y.kartUst!).toBeGreaterThanOrEqual(aralik.ust);
      expect(y.kartUst! + KART_YUKSEKLIK).toBeLessThanOrEqual(aralik.alt);
    });

    it("aralık yoksa ya da ≤ 4 squad varsa sonuç değişmez (tasarım)", () => {
      const a = agacYerlesimi(4, sec(3, 14), { ust: 900, alt: 1200 });
      const b = agacYerlesimi(4, sec(3, 14));
      expect(a).toEqual(b);
      expect(a.kisiUst[0]).toBeCloseTo(370 - (13 * (640 / 14)) / 2 - 18, 6);
    });
  });
});
