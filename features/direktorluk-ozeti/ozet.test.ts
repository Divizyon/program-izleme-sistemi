import { describe, expect, it } from "vitest";

import type { Kaynak, KaynakOkumasi } from "@/lib/kaynak-durumu";
import { panelMenusu } from "@/lib/panel-menusu";
import type { Program } from "@/lib/program-secimi";
import { HENUZ_GUNCELLEME_YOK } from "@/lib/son-guncelleme";

import {
  ARALIK_YOK,
  DONEM_ADI_YOK,
  EN_ESKI_VERI_ETIKETI,
  enEskiVeri,
  KART_ICERIGI_YOK,
  kaynakZamani,
  OZET_KAYNAKLARI,
  OZET_KARTLARI,
  ozetUstBilgisi,
  PROGRAM_OKUNAMADI,
  PROGRAM_YOK,
  VERI_ALINAMADI,
} from "./ozet";
import { ozetModeli } from "./kart-durumu";

const GUNCEL: Program = {
  id: 12,
  ad: "2026 Güz Programı",
  baslangic: "2026-09-14",
  bitis: "2026-12-31",
};
const basarili = (bitis: string, result = "success"): KaynakOkumasi => ({
  durum: "tamam",
  satir: { started_at: bitis, finished_at: bitis, result },
});
const HATA: KaynakOkumasi = { durum: "hata" };
const KAYITSIZ: KaynakOkumasi = { durum: "tamam", satir: null };

// En eskisi Marketplace: 14.12.2026 09:30 (Türkiye) = 06:30 UTC.
const AN: Record<Kaynak, KaynakOkumasi> = {
  gunluk: basarili("2026-12-14T08:00:00Z"),
  degerlendirme: basarili("2026-12-14T07:00:00Z"),
  marketplace: basarili("2026-12-14T06:30:00Z"),
  clickup: basarili("2026-12-14T09:00:00Z"),
};

const KAPSAM = { guncel: GUNCEL, baslangic: "2026-09-14", bitis: "2026-12-31" };

describe("Direktörlük özeti: menü (AC-1)", () => {
  it("Direktörlük menüde 'Direktörlük Özeti'ni en üstte, ilk alt başlık olarak görür (195)", () => {
    const [ilk] = panelMenusu("direktor");
    expect(ilk.baslik).toBe("Direktörlük Özeti");
    expect(ilk.acilir).toBe(true);
    expect(ilk.ogeler).toEqual([
      { ekran: "ozet", ad: "Direktörlük Özeti", adres: "/ozet" },
      { ekran: "ekip_ozeti", ad: "Ekip özeti", adres: "/katilim" },
    ]);
  });

  it("rolü olmayan hesaba menü boş", () => {
    expect(panelMenusu(null)).toEqual([]);
  });
});

describe("Direktörlük özeti: kart alanları", () => {
  it("beş alan, sırasıyla Katılım, Üretim, Gelişim, Destek, Ürün hedefi", () => {
    expect(OZET_KARTLARI.map((k) => k.baslik)).toEqual([
      "Katılım",
      "Üretim",
      "Gelişim",
      "Destek",
      "Ürün hedefi",
    ]);
    expect(OZET_KARTLARI).toHaveLength(5);
  });

  it("kart kodları benzersiz", () => {
    expect(new Set(OZET_KARTLARI.map((k) => k.kod)).size).toBe(5);
  });

  it("içeriği bağlı olmayan kartta yer tutucu metni tanımlı", () => {
    expect(KART_ICERIGI_YOK).not.toBe("");
  });
});

describe("Direktörlük özeti: üst bilgi (AC-4)", () => {
  it("dönem adı, tarih aralığı ve en eski veri var", () => {
    expect(ozetUstBilgisi({ durum: "tamam", kapsam: KAPSAM }, AN)).toEqual({
      donemAdi: "2026 Güz Programı",
      tarihAraligi: "14.09.2026 – 31.12.2026",
      enEskiVeri: "14.12.2026 09:30",
    });
  });

  it("tarih aralığı programın bitişik dönem zincirinin ilk ve son günüdür", () => {
    const u = ozetUstBilgisi(
      {
        durum: "tamam",
        kapsam: {
          guncel: GUNCEL,
          baslangic: "2026-06-01",
          bitis: "2027-01-15",
        },
      },
      AN,
    );
    expect(u.tarihAraligi).toBe("01.06.2026 – 15.01.2027");
  });

  it("program yoksa boş durum; en eski veri yine var", () => {
    expect(ozetUstBilgisi({ durum: "tamam", kapsam: null }, AN)).toEqual({
      donemAdi: PROGRAM_YOK,
      tarihAraligi: ARALIK_YOK,
      enEskiVeri: "14.12.2026 09:30",
    });
  });

  it("program okunamazsa bunu söyler", () => {
    expect(ozetUstBilgisi({ durum: "hata" }, AN).donemAdi).toBe(
      PROGRAM_OKUNAMADI,
    );
  });

  it("dönemin adı boşsa adsız dönem metni", () => {
    const u = ozetUstBilgisi(
      {
        durum: "tamam",
        kapsam: { ...KAPSAM, guncel: { ...GUNCEL, ad: "  " } },
      },
      AN,
    );
    expect(u.donemAdi).toBe(DONEM_ADI_YOK);
  });

  it("program yokken de beş kart alanı görünür", () => {
    expect(
      ozetModeli({ durum: "tamam", kapsam: null }, AN, {}).kartlar,
    ).toHaveLength(5);
  });
});

describe("Direktörlük özeti: en eski veri (PO, 14 Aralık)", () => {
  it("etiketi 'En eski veri'", () => {
    expect(EN_ESKI_VERI_ETIKETI).toBe("En eski veri");
  });

  it("kartların kaynakları: Günlük, ClickUp, 360°, Marketplace", () => {
    expect(
      Object.fromEntries(OZET_KARTLARI.map((k) => [k.kod, k.kaynak])),
    ).toEqual({
      katilim: "gunluk",
      uretim: "clickup",
      gelisim: "degerlendirme",
      destek: "gunluk",
      urun_hedefi: "marketplace",
    });
    expect([...OZET_KAYNAKLARI].sort()).toEqual([
      "clickup",
      "degerlendirme",
      "gunluk",
      "marketplace",
    ]);
  });

  it("kaynakların son güncellemelerinin en eskisi, Türkiye saatiyle", () => {
    // 31.12.2026 22:30 UTC = 01.01.2027 01:30 (Türkiye)
    const u = ozetUstBilgisi(
      { durum: "tamam", kapsam: KAPSAM },
      {
        ...AN,
        marketplace: basarili("2026-12-31T22:30:00Z"),
        gunluk: basarili("2027-01-02T10:00:00Z"),
        degerlendirme: basarili("2027-01-02T10:00:00Z"),
        clickup: basarili("2027-01-02T10:00:00Z"),
      },
    );
    expect(u.enEskiVeri).toBe("01.01.2027 01:30");
  });

  it("kısmi başarılı çalışma da güncellemedir", () => {
    const u = ozetUstBilgisi(
      { durum: "tamam", kapsam: KAPSAM },
      { ...AN, gunluk: basarili("2026-12-13T21:00:00Z", "partial") },
    );
    expect(u.enEskiVeri).toBe("14.12.2026 00:00");
  });

  it("ulaşılamayan kaynak (okunamadı ya da son çalışması başarısız) hesaba girmez", () => {
    const u = ozetUstBilgisi(
      { durum: "tamam", kapsam: KAPSAM },
      {
        ...AN,
        marketplace: HATA,
        degerlendirme: basarili("2026-12-01T00:00:00Z", "failed"),
      },
    );
    // Kalanlar: Günlük 11:00, ClickUp 12:00 (Türkiye) → en eskisi Günlük.
    expect(u.enEskiVeri).toBe("14.12.2026 11:00");
  });

  it("hiçbir kaynağa ulaşılamazsa 'Veri alınamadı'", () => {
    const u = ozetUstBilgisi(
      { durum: "tamam", kapsam: KAPSAM },
      {
        gunluk: HATA,
        degerlendirme: basarili("2026-12-14T07:00:00Z", "failed"),
        marketplace: HATA,
        clickup: HATA,
      },
    );
    expect(u.enEskiVeri).toBe(VERI_ALINAMADI);
  });

  it("ulaşılan kaynakların hiç kaydı yoksa 'Henüz güncelleme kaydı yok'", () => {
    expect(
      ozetUstBilgisi(
        { durum: "tamam", kapsam: KAPSAM },
        {
          gunluk: KAYITSIZ,
          degerlendirme: KAYITSIZ,
          marketplace: HATA,
          clickup: KAYITSIZ,
        },
      ).enEskiVeri,
    ).toBe(HENUZ_GUNCELLEME_YOK);
  });

  it("kaydı olmayan kaynak, diğerlerinin en eskisini değiştirmez", () => {
    expect(
      ozetUstBilgisi(
        { durum: "tamam", kapsam: KAPSAM },
        { ...AN, marketplace: KAYITSIZ },
      ).enEskiVeri,
    ).toBe("14.12.2026 10:00");
  });

  it("bitiş anı yoksa başlangıç anı kullanılır", () => {
    expect(
      kaynakZamani({
        durum: "tamam",
        satir: {
          started_at: "2026-12-14T06:30:00Z",
          finished_at: null,
          result: "success",
        },
      }),
    ).toEqual({ durum: "ulasildi", zaman: new Date("2026-12-14T06:30:00Z") });
  });

  it("boş liste 'Veri alınamadı'", () => {
    expect(enEskiVeri([])).toBe(VERI_ALINAMADI);
  });
});

describe("Direktörlük özeti: kişi verisi yok (AC-5)", () => {
  const YASAKLI_ANAHTAR = [
    "eposta",
    "email",
    "e_posta",
    "kullaniciId",
    "kullanici_id",
    "user_id",
    "puan",
    "katilimci",
    "uyeler",
  ];

  function anahtarlar(deger: unknown, yol: string[] = []): string[] {
    if (Array.isArray(deger)) return deger.flatMap((d) => anahtarlar(d, yol));
    if (deger !== null && typeof deger === "object") {
      return Object.entries(deger).flatMap(([k, v]) => [
        k,
        ...anahtarlar(v, [...yol, k]),
      ]);
    }
    return [];
  }

  it("ekrana giden modelde yalnızca dönem, tarih ve kart başlıkları var", () => {
    const model = ozetModeli({ durum: "tamam", kapsam: KAPSAM }, AN, {});
    expect(Object.keys(model).sort()).toEqual(["kartlar", "ustBilgi"]);
    expect(Object.keys(model.ustBilgi).sort()).toEqual([
      "donemAdi",
      "enEskiVeri",
      "tarihAraligi",
    ]);
    for (const kart of model.kartlar) {
      expect(Object.keys(kart).sort()).toEqual(["baslik", "durum", "kod"]);
    }
  });

  it("modelde kişi adı, e-posta ya da kullanıcı kimliği anahtarı yok; değerlerde e-posta ve UUID yok", () => {
    const model = ozetModeli({ durum: "tamam", kapsam: KAPSAM }, AN, {});
    const anahtar = anahtarlar(model).map((k) => k.toLowerCase());
    for (const yasak of YASAKLI_ANAHTAR) {
      expect(anahtar).not.toContain(yasak.toLowerCase());
    }
    const metin = JSON.stringify(model);
    expect(metin).not.toMatch(/@/);
    expect(metin).not.toMatch(
      /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i,
    );
  });
});
