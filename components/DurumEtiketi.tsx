import { durumEtiketi, type Durum, type DurumEtiketi } from "@/lib/durum";

// Renk token'ları DESIGN.md'den; Tailwind sınıfları tam yazılır ki derlemede
// bulunabilsin.
// Durum rengi yalnızca ikonda ve %16 tonlu zeminde; yazı text rengindedir
// (DESIGN_RULES §4, §8 ".state").
const ZEMIN: Record<DurumEtiketi["renk"], string> = {
  destructive: "bg-destructive-subtle",
  warning: "bg-warning-subtle",
  success: "bg-success-subtle",
};

const IKON: Record<DurumEtiketi["renk"], string> = {
  destructive: "text-destructive",
  warning: "text-warning",
  success: "text-success",
};

/**
 * Kritik / Sınırda / Normal etiketi (T-26.0 · T-26.1). Metin her zaman
 * yazılıdır; ikon ve renk tek başına anlam taşımaz (AC-26.4). Durum yoksa
 * (oran "—") etiket yerine "—" yazar.
 */
export function DurumEtiketiRozeti({ durum }: { durum: Durum | null }) {
  const etiket = durumEtiketi(durum);
  if (etiket === null) {
    return <span className="text-muted-foreground">—</span>;
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-body-sm font-medium text-foreground ${ZEMIN[etiket.renk]}`}
    >
      <span aria-hidden="true" className={IKON[etiket.renk]}>
        {etiket.ikon}
      </span>
      {etiket.metin}
    </span>
  );
}
