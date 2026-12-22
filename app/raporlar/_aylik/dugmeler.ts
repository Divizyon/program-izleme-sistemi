/**
 * İkincil düğme (DESIGN.md: `muted` dolgu, üzerine gelince `muted-hover`):
 * ana düğmeyle aynı yükseklikte; ikon ve yazı text renginde.
 */
export const IKINCIL_DUGME =
  "inline-flex h-10 items-center justify-center gap-2 bg-muted px-4 text-body-md font-medium whitespace-nowrap text-foreground transition-colors duration-200 hover:bg-muted-hover motion-reduce:transition-none";

/**
 * Rapor bölüm başlığı: BOLUM_BASLIGI'nin yazı biçimi, soldaki dikey çizgi
 * olmadan (Sıla Aktaş, 22 Aralık: "bu tarz çizgiler kaldırılsın"; yalnız
 * Raporlar).
 */
export const RAPOR_BASLIGI =
  "flex items-center gap-2 font-heading text-heading-md text-foreground";
