import type { GelisimProgrami } from "./gelisim-programi";

// Değerlendirme sonuçlarının dört sayfası menüde (Sıla Ergezen, 23 Ara).
//
// Eskiden tek ekranda (/degerlendirme) "1 / 4" sayfa geçişiyle dolaşılıyordu
// ve Katılımcılar › Değerlendirme Sonuçları'ndan açılıyordu. Artık her
// programın (Yazılım, Yeni Medya, Animasyon) altında dört başlık var; her biri
// kendi adresinde açılır: /degerlendirme/<program>/<sayfa>.
//
// Yeni adlar PO'nun verdiği sırayla eski sayfalara eşlendi (Genel bakış →
// Değerlendirme Sonuçları, Katılımcı puanları → Envanter Değerlendirmesi,
// Değerlendirme → Değerlendirme Detayı, Role göre seviyeler → Yetkinlik
// Seviyeleri). Eşleşme PR açıklamasında yazılı.

export const DEGERLENDIRME_SAYFALARI = [
  { kod: "genel", yol: "sonuclar", ad: "Değerlendirme Sonuçları" },
  { kod: "puanlar", yol: "envanter", ad: "Envanter Değerlendirmesi" },
  { kod: "degerlendirme", yol: "detay", ad: "Değerlendirme Detayı" },
  { kod: "rol", yol: "seviyeler", ad: "Yetkinlik Seviyeleri" },
] as const;

export type DegerlendirmeSayfasi =
  (typeof DEGERLENDIRME_SAYFALARI)[number]["kod"];

/** Adresteki program parçası. */
export const PROGRAM_YOLLARI: Readonly<Record<GelisimProgrami, string>> = {
  yazilim: "yazilim",
  yeni_medya: "yeni-medya",
  animasyon: "animasyon",
};

/** Programın değerlendirme sayfasının adresi. */
export function degerlendirmeAdresi(
  program: GelisimProgrami,
  sayfa: DegerlendirmeSayfasi,
): string {
  const yol = DEGERLENDIRME_SAYFALARI.find((s) => s.kod === sayfa)!.yol;
  return `/degerlendirme/${PROGRAM_YOLLARI[program]}/${yol}`;
}

/** Adres parçalarından program ve sayfa; tanınmazsa null. */
export function degerlendirmeAdresiniCoz(
  programYolu: string,
  sayfaYolu: string,
): { program: GelisimProgrami; sayfa: DegerlendirmeSayfasi } | null {
  const program = (
    Object.entries(PROGRAM_YOLLARI) as [GelisimProgrami, string][]
  ).find(([, y]) => y === programYolu)?.[0];
  const sayfa = DEGERLENDIRME_SAYFALARI.find((s) => s.yol === sayfaYolu)?.kod;
  return program && sayfa ? { program, sayfa } : null;
}
