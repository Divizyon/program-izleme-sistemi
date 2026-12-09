import { sifirlaGorunurMu, sifirlamaSorgusu } from "@/lib/filtreleri-sifirla";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

/**
 * 'Filtreleri Sıfırla' · T-38.1 (AC-38.1, AC-38.2). Filtre çubuğunda yalnızca
 * bir filtre varsayılandan farklıysa görünür. Tıklanınca ekip, tarih ve devam
 * filtresi varsayılana döner; adres değiştiği için veri sunucuda yeniden
 * okunur. Bağlantı olduğu için JavaScript gerektirmez.
 */
export function FiltreleriSifirla({
  filtre,
  gorunur = sifirlaGorunurMu(filtre),
}: {
  filtre: OrtakFiltre;
  /** Verilmezse T-38.1 kuralı; ekran başka bir kural verebilir (ör. T-39.1). */
  gorunur?: boolean;
}) {
  if (!gorunur) return null;
  const sorgu = sifirlamaSorgusu(filtre);
  return (
    <a
      href={sorgu === "" ? "?" : `?${sorgu}`}
      className="inline-flex h-8 items-center justify-center rounded-sm bg-muted text-body-md text-foreground hover:bg-muted-hover px-3 font-medium"
    >
      Filtreleri Sıfırla
    </a>
  );
}
