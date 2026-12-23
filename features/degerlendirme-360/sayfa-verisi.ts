import type {
  Degerlendirme360Verisi,
  DonemGorunumu,
} from "@/lib/degerlendirme-360/okuma";
import type { DegerlendirmeSayfasi } from "@/lib/degerlendirme-sayfalari";

/** Sayfanın kullandığı dönem listeleri; ötekiler tarayıcıya boş gider. */
const LISTELER = {
  genel: ["kisiPuanlari", "ozFarklari"],
  degerlendirme: ["kisiPuanlari"],
  puanlar: ["kisiPuanlari", "ozFarklari", "metinler"],
  rol: ["kisiPuanlari", "kisiSeviyeleri", "rolSeviyeleri"],
} as const satisfies Record<DegerlendirmeSayfasi, (keyof DonemGorunumu)[]>;

/**
 * Sayfa yalnız kendi verisini tarayıcıya gönderir (Performans, 23 Aralık):
 * dört sayfa aynı okumayı paylaşır, tamamı ~1,7 MB'tı. null alanların anlamı
 * korunur (iliskiler null = yetki yok).
 */
export function sayfaVerisi(
  veri: Degerlendirme360Verisi,
  sayfa: DegerlendirmeSayfasi,
): Degerlendirme360Verisi {
  const kalan: readonly string[] = LISTELER[sayfa];
  const liste = <K extends keyof DonemGorunumu>(d: DonemGorunumu, ad: K) =>
    kalan.includes(ad) ? d[ad] : ([] as unknown as DonemGorunumu[K]);
  return {
    ...veri,
    donemler: veri.donemler.map((d) => ({
      ...d,
      ekipSeviyeleri: [],
      kisiSeviyeleri: liste(d, "kisiSeviyeleri"),
      kisiPuanlari: liste(d, "kisiPuanlari"),
      rolSeviyeleri: liste(d, "rolSeviyeleri"),
      ozFarklari: liste(d, "ozFarklari"),
      metinler: liste(d, "metinler"),
    })),
    programEkipSonuclari: sayfa === "genel" ? veri.programEkipSonuclari : {},
    iliskiler:
      veri.iliskiler && (sayfa === "degerlendirme" ? veri.iliskiler : []),
    envanter: sayfa === "genel" ? veri.envanter : null,
    karsilastirma: null,
    seviyeKarsilastirmasi: null,
  };
}
