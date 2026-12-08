import { durumEtiketi, type Durum, type DurumEtiketi } from "@/lib/durum";

// Renk token'ları DESIGN.md'den; Tailwind sınıfları tam yazılır ki derlemede
// bulunabilsin.
const SINIFLAR: Record<DurumEtiketi["renk"], string> = {
  destructive: "bg-destructive-subtle text-destructive",
  warning: "bg-warning-subtle text-warning",
  success: "bg-success-subtle text-success",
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
      className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-body-sm font-medium ${SINIFLAR[etiket.renk]}`}
    >
      <span aria-hidden="true">{etiket.ikon}</span>
      {etiket.metin}
    </span>
  );
}
