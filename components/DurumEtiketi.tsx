import { durumEtiketi, type Durum, type DurumEtiketi } from "@/lib/durum";

// Renk token'ları DESIGN.md'den; Tailwind sınıfları tam yazılır ki derlemede
// bulunabilsin.
// Sınırda ve Normal'de durum rengi yalnızca ikonda ve %16 tonlu zeminde;
// yazı text rengindedir (DESIGN_RULES §4, §8 ".state"). Kritik dikkat
// çeksin diye parlak kırmızı dolu zeminde; yazı ve işaret siyah, iki modda
// da aynı (4.60:1; beyaz yazı 3.91:1'di, TL PR #261).
const ZEMIN: Record<DurumEtiketi["renk"], string> = {
  destructive: "bg-kritik-zemin text-siyah",
  warning: "bg-warning-subtle text-foreground",
  success: "bg-success-subtle text-foreground",
};

const IKON: Record<DurumEtiketi["renk"], string> = {
  destructive: "text-siyah",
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
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-body-sm font-medium ${ZEMIN[etiket.renk]}`}
    >
      <span aria-hidden="true" className={IKON[etiket.renk]}>
        {etiket.ikon}
      </span>
      {etiket.metin}
    </span>
  );
}
