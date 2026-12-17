import { describe, expect, it } from "vitest";

import {
  KARAR_NOTU_EN_UZUN,
  KARAR_NOTU_METINLERI,
  kararAlindiMi,
  kararBekleyenAcikSayisi,
  kararNotuSemasi,
  sprintUyariSayilari,
  uyariKimligiSemasi,
} from "./uyari-karar";

describe("kararNotuSemasi (E7-T07, AC-08.4)", () => {
  it("boş ya da yalnız boşluk olan not kaydedilmez", () => {
    for (const deger of ["", "   ", "\n\t ", null, undefined]) {
      const sonuc = kararNotuSemasi.safeParse(deger);
      expect(sonuc.success).toBe(false);
      expect(sonuc.error?.issues[0]?.message).toBe(KARAR_NOTU_METINLERI.bos);
    }
  });

  it("baştaki ve sondaki boşluk atılır; satır sonları kalır", () => {
    expect(kararNotuSemasi.parse("  Mentorla görüşüldü.\nTakipte.  ")).toBe(
      "Mentorla görüşüldü.\nTakipte.",
    );
  });

  it("çok uzun not reddedilir", () => {
    expect(
      kararNotuSemasi.safeParse("a".repeat(KARAR_NOTU_EN_UZUN)).success,
    ).toBe(true);
    const uzun = kararNotuSemasi.safeParse("a".repeat(KARAR_NOTU_EN_UZUN + 1));
    expect(uzun.error?.issues[0]?.message).toBe(KARAR_NOTU_METINLERI.uzun);
  });

  it("uyarı kimliği pozitif tam sayı", () => {
    expect(uyariKimligiSemasi.parse("12")).toBe(12);
    for (const deger of ["0", "-1", "1.5", "abc", null]) {
      expect(uyariKimligiSemasi.safeParse(deger).success).toBe(false);
    }
  });
});

describe("karar durumu (AC-09.1–09.3)", () => {
  it("notu olan uyarı Karar alındı (Epic 6 kontrol listesi)", () => {
    expect(kararAlindiMi({ kararDurumu: "decided" })).toBe(true);
    expect(kararAlindiMi({ kararDurumu: "pending" })).toBe(false);
  });

  it("karar alınmamış açık uyarı sayısı: kapanan ve kararı alınan sayılmaz", () => {
    expect(
      kararBekleyenAcikSayisi([
        { kapanma: null, kararDurumu: "pending" },
        { kapanma: null, kararDurumu: "pending" },
        { kapanma: null, kararDurumu: "decided" },
        { kapanma: new Date(), kararDurumu: "pending" },
      ]),
    ).toBe(2);
  });
});

describe("sprintUyariSayilari (Epic 9, AC-09.5)", () => {
  const SPRINT = { baslangic: "2026-12-07", bitis: "2026-12-20" };

  it("sprintte oluşan ve karar alınan uyarı sayısı; gün Türkiye saatiyle", () => {
    expect(
      sprintUyariSayilari(
        [
          // 6 Aralık 23:30 UTC = 7 Aralık 02:30 TR: sprintte.
          { ilkGorulme: "2026-12-06T23:30:00Z", kararDurumu: "decided" },
          { ilkGorulme: "2026-12-10T09:00:00Z", kararDurumu: "pending" },
          { ilkGorulme: "2026-12-20T20:59:00Z", kararDurumu: "decided" },
          // 20 Aralık 21:00 UTC = 21 Aralık 00:00 TR: sprintten sonra.
          { ilkGorulme: "2026-12-20T21:00:00Z", kararDurumu: "decided" },
          // 6 Aralık 20:59 UTC = 6 Aralık 23:59 TR: sprintten önce.
          { ilkGorulme: "2026-12-06T20:59:00Z", kararDurumu: "decided" },
          { ilkGorulme: "bozuk", kararDurumu: "decided" },
        ],
        SPRINT,
      ),
    ).toEqual({ olusan: 3, kararAlinan: 2 });
  });

  it("yalnız iki sayı döner; not metni ve kişi yok", () => {
    const sonuc = sprintUyariSayilari(
      [{ ilkGorulme: "2026-12-10T09:00:00Z", kararDurumu: "decided" }],
      SPRINT,
    );
    expect(Object.keys(sonuc).sort()).toEqual(["kararAlinan", "olusan"]);
  });
});
