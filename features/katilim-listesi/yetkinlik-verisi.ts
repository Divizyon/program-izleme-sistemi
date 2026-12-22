import "server-only";

import { okumaHatasiKaydi, loguDene } from "@/lib/okuma-logu";
import {
  degerlendirme360Bagimliliklari,
  yetkinlikDonemSatirlariniOku,
} from "@/lib/supabase/degerlendirme-360-deposu";

import { kisiYetkinlikleri, type YetkinlikVerisi } from "./yetkinlik";

// Katılımcı listesi · Genel profil için 360° dönem, yetkinlik ve puanlar.
// Sıra: kişi düzeyi izni (oturumla, has_permission), sonra görünüm
// (service_role, depo). Okuma import_log'a yanıttan sonra yazılır. Okunamazsa
// liste yine açılır; yalnız grafik "okunamadı" der.

export async function yetkinlikVerisiniOku(
  sprintAdlari: Promise<ReadonlyMap<string, string>>,
): Promise<YetkinlikVerisi> {
  const baslangic = new Date();
  let izin;
  try {
    izin = await degerlendirme360Bagimliliklari.izinler();
  } catch (hata) {
    console.error(hata);
    return { durum: "hata" };
  }
  if (!izin.kisiOkur) return { durum: "yetkisiz" };
  try {
    const satirlar = await yetkinlikDonemSatirlariniOku();
    const { kisiler, gecerli } = kisiYetkinlikleri(
      satirlar,
      await sprintAdlari,
    );
    void loguDene("degerlendirme", () =>
      degerlendirme360Bagimliliklari.logYaz({
        baslangic,
        bitis: new Date(),
        sonuc: gecerli === satirlar.length ? "success" : "partial",
        islenen: gecerli,
        reddedilen: satirlar.length - gecerli,
        hatalar: [],
      }),
    );
    return { durum: "tamam", kisiler };
  } catch (hata) {
    console.error(hata);
    void loguDene("degerlendirme", () =>
      degerlendirme360Bagimliliklari.logYaz({
        baslangic,
        bitis: new Date(),
        sonuc: "failed",
        islenen: 0,
        reddedilen: 0,
        hatalar: [okumaHatasiKaydi("yetkinlik-okuma", hata)],
      }),
    );
    return { durum: "hata" };
  }
}
