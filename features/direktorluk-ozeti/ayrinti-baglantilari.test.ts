import { describe, expect, it } from "vitest";

import { guvenliGeriAdresi } from "@/lib/geri-adresi";
import { EKRANLAR } from "@/lib/yetki";
import { ortakFiltreyiOku } from "@/lib/ortak-filtre";

import {
  AYRINTI_BAGLANTILARI,
  ayrintiAdresi,
  FILTRELI,
  ozetFiltresi,
} from "./ayrinti-baglantilari";
import { OZET_KARTLARI, type UstBilgiGirdisi } from "./ozet";

const kapsam = (): UstBilgiGirdisi => ({
  durum: "tamam",
  kapsam: {
    baslangic: "2026-09-07",
    bitis: "2027-01-31",
    guncel: { ad: "Güz" },
  } as never,
});
const PROGRAM_YOK: UstBilgiGirdisi = { durum: "tamam", kapsam: null };
const HATA: UstBilgiGirdisi = { durum: "hata" };

describe("ayrıntı bağlantıları (E8-T10)", () => {
  it("her kartın bir ayrıntı ekranı ve bağlantı adı var", () => {
    expect(Object.keys(AYRINTI_BAGLANTILARI).sort()).toEqual(
      OZET_KARTLARI.map((k) => k.kod).sort(),
    );
    for (const k of OZET_KARTLARI) {
      expect(AYRINTI_BAGLANTILARI[k.kod].ad).toBe(`${k.baslik} ayrıntısı`);
    }
  });

  it("yollar lib/yetki.ts EKRANLAR adresleriyle aynı; adres değişirse test kırılır", () => {
    const adresler = new Set<string>(
      Object.values(EKRANLAR).map((e) => e.adres),
    );
    for (const { adres } of Object.values(AYRINTI_BAGLANTILARI)) {
      expect(adresler.has(adres), adres).toBe(true);
    }
  });

  it("eşleştirme: katılım, destek, üretim, gelişim, ürün hedefi", () => {
    expect(
      Object.fromEntries(
        Object.entries(AYRINTI_BAGLANTILARI).map(([k, v]) => [k, v.adres]),
      ),
    ).toEqual({
      katilim: "/katilim",
      destek: "/katilim/gunluk",
      uretim: "/program/ozet",
      gelisim: "/degerlendirme",
      urun_hedefi: "/program/urun-hedefi",
    });
  });

  it("dönem varsa katılım ve destek: tüm ekipler (ekip yok) + özetin dönem aralığı", () => {
    for (const kod of ["katilim", "destek"] as const) {
      const adres = ayrintiAdresi(kod, kapsam());
      const [yol, sorgu] = adres.split("?");
      expect(yol).toBe(AYRINTI_BAGLANTILARI[kod].adres);
      const sp = new URLSearchParams(sorgu);
      expect(sp.has("ekip")).toBe(false);
      expect(sp.get("geri")).toBe("/ozet");
      expect(sp.get("baslangic")).toBe("2026-09-07");
      expect(sp.get("bitis")).toBe("2027-01-31");
      // Ekranın okuduğu filtreyle gidiş-dönüş aynı.
      expect(
        ortakFiltreyiOku(Object.fromEntries(sp), {
          ekipler: [],
          siralamaAlanlari: [],
        } as never).tarih,
      ).toEqual({
        tur: "aralik",
        baslangic: "2026-09-07",
        bitis: "2027-01-31",
      });
    }
  });

  it("aktif program yok ya da okunamadı: tarih eklenmez (Tüm Program)", () => {
    for (const girdi of [PROGRAM_YOK, HATA]) {
      expect(ayrintiAdresi("katilim", girdi)).toBe("/katilim?geri=%2Fozet");
      expect(ayrintiAdresi("destek", girdi)).toBe(
        "/katilim/gunluk?geri=%2Fozet",
      );
      expect(ozetFiltresi(girdi).tarih).toEqual({ tur: "tum-program" });
    }
  });

  it("üretim, gelişim, ürün hedefi şimdilik parametresiz (TL cevabı bekleniyor)", () => {
    for (const kod of ["uretim", "gelisim", "urun_hedefi"] as const) {
      expect(FILTRELI.has(kod)).toBe(false);
      expect(ayrintiAdresi(kod, kapsam())).toBe(
        `${AYRINTI_BAGLANTILARI[kod].adres}?geri=%2Fozet`,
      );
    }
  });

  it("beş kartın hepsi geçerli bir geri adresi taşır", () => {
    for (const k of OZET_KARTLARI) {
      for (const girdi of [kapsam(), PROGRAM_YOK, HATA]) {
        const sp = new URLSearchParams(
          ayrintiAdresi(k.kod, girdi).split("?")[1],
        );
        expect(guvenliGeriAdresi(sp.get("geri") ?? undefined)).toBe("/ozet");
      }
    }
  });
});
