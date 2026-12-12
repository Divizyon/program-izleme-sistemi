import { sifirlaGorunurMu, sifirlamaSorgusu } from "@/lib/filtreleri-sifirla";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

import { Ikon } from "./Ikon";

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
      className="group/sifirla inline-flex h-10 items-center justify-center gap-2 rounded-full ps-3.5 pe-4 text-body-md font-medium text-muted-foreground transition-colors duration-200 hover:bg-muted hover:text-foreground motion-reduce:transition-none"
    >
      <span className="transition-transform duration-300 ease-out group-hover/sifirla:rotate-90 motion-reduce:transition-none">
        <Ikon ad="kapat" />
      </span>
      Filtreleri Sıfırla
    </a>
  );
}
