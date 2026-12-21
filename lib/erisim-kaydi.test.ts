import { describe, expect, it } from "vitest";

import { ERISIM_KAYDI_EKRANI } from "./erisim-kaydi";
import { EKRANLAR, type Ekran } from "./yetki";

// participant_access_log_screen_check kısıtının kabul ettiği değerler
// (divizyon-veri docs/izleme/erisim-kaydi.md). Kısıt değişirse bu liste ve
// belge birlikte güncellenir.
const VERITABANI_EKRANLARI = [
  "katilimci_detayi",
  "katilimci_listesi",
  "katilimci_haftalik_degisim",
  "degerlendirme_360",
  "eslesmeyen_kayitlar",
  "etkinlik_detayi",
  "uretim_urunleri",
  "uyarilar",
  // divizyon-veri#270 (20261215180000): erişim kayıtları ekranının kendi kaydı.
  "erisim_kayitlari",
  // Katılımcı listesi V1 (z8r3fedvdk): divizyon-veri migration'ı ile eklenir.
  "katilimci_tum_listesi",
];

const bireysel = (Object.keys(EKRANLAR) as Ekran[]).filter(
  (e) => EKRANLAR[e].veri === "bireysel",
);

describe("bireysel ekranlar ve erişim kaydı (US-5.5.3)", () => {
  it("bireysel veri gösteren her ekranın kayıt değeri tanımlı", () => {
    const eksik = bireysel.filter((e) => !(e in ERISIM_KAYDI_EKRANI));
    expect(eksik).toEqual([]);
  });

  it("kayıt değeri veritabanı kısıtının kabul ettiği bir değer", () => {
    for (const [ekran, deger] of Object.entries(ERISIM_KAYDI_EKRANI)) {
      if (deger === null) continue;
      expect(VERITABANI_EKRANLARI, ekran).toContain(deger);
    }
  });

  it("her bireysel ekran kayıt yazar; erişim kayıtları ekranı dahil (Kural 5)", () => {
    const yazilmayan = Object.entries(ERISIM_KAYDI_EKRANI)
      .filter(([, deger]) => deger === null)
      .map(([ekran]) => ekran);
    expect(yazilmayan).toEqual([]);
  });

  it("tanımda toplu bir ekran yok", () => {
    for (const ekran of Object.keys(ERISIM_KAYDI_EKRANI)) {
      expect(EKRANLAR[ekran as Ekran].veri, ekran).toBe("bireysel");
    }
  });
});
