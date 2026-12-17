import { describe, expect, it, vi } from "vitest";

import {
  ISTEK_GECERSIZ,
  raporDosyasiIstegi,
  type DosyaIstegiBagimliliklari,
} from "./dosya-istegi";
import { ARSIVLENEMEDI, DOSYA_OLUSTURULAMADI } from "./indirme";

// İstek yalnız seçimleri taşır (E9-T06 ön şartı); değer sunucudan okunur.
const govde = {
  tur: "aylik",
  bicim: "pdf",
  ay: "2026-11",
  gostergeler: ["devam_orani"],
};

function bagimliliklar(
  degisen: Partial<DosyaIstegiBagimliliklari> = {},
): DosyaIstegiBagimliliklari {
  return {
    oturum: { kullaniciId: "k-1", rol: "direktor" },
    govde,
    simdi: new Date("2026-12-17T07:00:00Z"),
    direktorAdiniOku: vi.fn(async () => "Örnek Direktör"),
    sunucuVerisiniOku: vi.fn(async () => ({
      veriTarihi: null,
      veriBaslangici: null,
      programlar: [],
    })),
    icerikVerisiniOku: vi.fn(async () => ({
      tur: "aylik" as const,
      okumalar: { devam_orani: { durum: "var" as const, deger: "%80" } },
    })),
    uret: vi.fn(async (dosya, bicim) => ({
      dosyaAdi: `${dosya.dosyaAdi}.${bicim}`,
      mimeTuru: "application/pdf",
      baytlar: new Uint8Array([bicim === "xlsx" ? 1 : 2]),
    })),
    arsivle: vi.fn(async () => {}),
    hataKaydet: vi.fn(),
    ...degisen,
  };
}

describe("raporDosyasiIstegi (E9-T05)", () => {
  it("oturum yoksa 401, rolü yoksa 403; dosya üretilmez", async () => {
    const yok = bagimliliklar({ oturum: null });
    expect((await raporDosyasiIstegi(yok)).durum).toBe(401);
    const rolsuz = bagimliliklar({ oturum: { kullaniciId: "k", rol: null } });
    expect((await raporDosyasiIstegi(rolsuz)).durum).toBe(403);
    expect(rolsuz.uret).not.toHaveBeenCalled();
  });

  it("biçimsiz istek 400; okuma ve üretim yapılmaz", async () => {
    const b = bagimliliklar({ govde: { ...govde, bicim: undefined } });
    expect(await raporDosyasiIstegi(b)).toEqual({
      durum: 400,
      mesaj: ISTEK_GECERSIZ,
    });
    expect(b.sunucuVerisiniOku).not.toHaveBeenCalled();
    expect(b.icerikVerisiniOku).not.toHaveBeenCalled();
    expect(b.uret).not.toHaveBeenCalled();
  });

  it("istemciden değer kabul edilmez: değer taşıyan eski istek 400", async () => {
    const b = bagimliliklar({
      govde: {
        ...govde,
        gostergeler: [{ ad: "Devam", deger: "%99", birim: "%", kaynak: "k" }],
      },
    });
    expect((await raporDosyasiIstegi(b)).durum).toBe(400);
    expect(b.icerikVerisiniOku).not.toHaveBeenCalled();
    expect(b.uret).not.toHaveBeenCalled();
  });

  it("değer sunucunun okumasından gelir ve seçimle okunur", async () => {
    const b = bagimliliklar();
    await raporDosyasiIstegi(b);
    expect(b.icerikVerisiniOku).toHaveBeenCalledWith({
      tur: "aylik",
      bicim: "pdf",
      ay: "2026-11",
      gostergeler: ["devam_orani"],
    });
    const [dosya] = vi.mocked(b.uret).mock.calls[0]!;
    expect(JSON.stringify(dosya)).toContain("%80");
  });

  it("bilinmeyen gösterge kodu 400; dosya üretilmez", async () => {
    const b = bagimliliklar({
      govde: { ...govde, gostergeler: ["devam_orani", "uydurma"] },
    });
    expect(await raporDosyasiIstegi(b)).toEqual({
      durum: 400,
      mesaj: ISTEK_GECERSIZ,
    });
    expect(b.uret).not.toHaveBeenCalled();
  });

  it("geçerli istek seçilen biçimde tek dosya üretir; raporu alan oturumdaki kişi", async () => {
    const b = bagimliliklar();
    const sonuc = await raporDosyasiIstegi(b);
    expect(sonuc).toMatchObject({
      durum: 200,
      dosya: { dosyaAdi: "aylik-gosterge-raporu-2026-11.pdf" },
    });
    expect(b.direktorAdiniOku).toHaveBeenCalledWith("k-1");
    const [dosya] = vi.mocked(b.uret).mock.calls[0]!;
    expect(dosya.ustBilgi).toContainEqual(["Raporu alan", "Örnek Direktör"]);
  });

  it("verinin başladığı gün sunucudan okunur ve ilk ayın notuna girer", async () => {
    const b = bagimliliklar({
      sunucuVerisiniOku: vi.fn(async () => ({
        veriTarihi: null,
        veriBaslangici: "2026-11-20",
        programlar: [],
      })),
    });
    await raporDosyasiIstegi(b);
    const [dosya] = vi.mocked(b.uret).mock.calls[0]!;
    expect(dosya.notlar).toContain(
      "Veri 20 Kasım'dan itibaren · Kapsanan tarih aralığı: 20–30 Kasım 2026",
    );
  });

  it("raporu alanın adı okunamazsa dosya üretilmez, hata mesajı döner", async () => {
    const b = bagimliliklar({ direktorAdiniOku: vi.fn(async () => null) });
    expect(await raporDosyasiIstegi(b)).toEqual({
      durum: 500,
      mesaj: DOSYA_OLUSTURULAMADI,
    });
    expect(b.uret).not.toHaveBeenCalled();
  });

  it("üretim hata verirse 500 ve hata kaydı", async () => {
    const b = bagimliliklar({
      uret: vi.fn(async () => {
        throw new Error("yazı tipi yok");
      }),
    });
    expect(await raporDosyasiIstegi(b)).toEqual({
      durum: 500,
      mesaj: DOSYA_OLUSTURULAMADI,
    });
    expect(b.hataKaydet).toHaveBeenCalledTimes(1);
  });

  it("indirilen biçim hangisi olursa olsun iki biçim aynı modelden arşivlenir", async () => {
    const b = bagimliliklar();
    const sonuc = await raporDosyasiIstegi(b);
    expect(b.uret).toHaveBeenCalledTimes(2);
    const [[xlsxModeli, b1], [pdfModeli, b2]] = vi.mocked(b.uret).mock.calls;
    expect([b1, b2]).toEqual(["xlsx", "pdf"]);
    expect(xlsxModeli).toBe(pdfModeli);
    expect(b.arsivle).toHaveBeenCalledWith({
      donem: { tur: "aylik", ay: "2026-11" },
      alanKisi: "k-1",
      alinmaAni: new Date("2026-12-17T07:00:00Z"),
      xlsx: new Uint8Array([1]),
      pdf: new Uint8Array([2]),
    });
    // İstenen biçim (pdf) döner.
    expect(sonuc).toMatchObject({
      durum: 200,
      dosya: { baytlar: new Uint8Array([2]) },
    });
  });

  it("sprint özeti sprint kimliğiyle arşivlenir", async () => {
    const b = bagimliliklar({
      govde: { tur: "sprint", bicim: "xlsx", sprint: "3" },
      icerikVerisiniOku: vi.fn(async () => ({
        tur: "sprint" as const,
        veri: {
          sprintler: [],
          sprint: {
            id: 3,
            programId: 1,
            ad: "Sprint 3",
            baslangic: "2026-12-03",
            bitis: "2026-12-16",
          },
          uretim: null,
          planDegisikligi: null,
          uyarilar: null,
          devamOrani: null,
        },
      })),
    });
    expect((await raporDosyasiIstegi(b)).durum).toBe(200);
    expect(vi.mocked(b.arsivle).mock.calls[0]![0].donem).toEqual({
      tur: "sprint",
      sprintId: 3,
    });
  });

  it("arşive kaydedilemezse hata mesajı döner ve dosya inmez", async () => {
    const b = bagimliliklar({
      arsivle: vi.fn(async () => {
        throw new Error("bucket yok");
      }),
    });
    expect(await raporDosyasiIstegi(b)).toEqual({
      durum: 500,
      mesaj: ARSIVLENEMEDI,
    });
    expect(b.hataKaydet).toHaveBeenCalledWith(
      "rapor arşive kaydedilemedi",
      expect.any(Error),
    );
  });

  it("dosya üretilemezse arşive yazılmaz", async () => {
    const b = bagimliliklar({
      uret: vi.fn(async () => {
        throw new Error("yazı tipi yok");
      }),
    });
    expect((await raporDosyasiIstegi(b)).durum).toBe(500);
    expect(b.arsivle).not.toHaveBeenCalled();
  });
});
