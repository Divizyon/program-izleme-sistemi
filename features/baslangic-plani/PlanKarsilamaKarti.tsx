import type { Gun } from "@/lib/devam";
import type { PlanKarsilamaOrani } from "@/lib/plan-karsilama-orani";
import { formatGun } from "@/lib/tarih";

export interface PlanKarsilamaKartiProps {
  sonuc: PlanKarsilamaOrani;
  secilenGun: Gun;
}

/**
 * Seçilen güne kadar teslimi planlanan epic'lerin karşılama oranı (T-42.2,
 * US-42 / AC-42.3). Metin ve hesap lib/plan-karsilama-orani.ts'ten gelir.
 */
export function PlanKarsilamaKarti({
  sonuc,
  secilenGun,
}: PlanKarsilamaKartiProps) {
  const gunMetni = formatGun(secilenGun);

  return (
    <section
      aria-label="Plan karşılama oranı"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-card motion-safe:animate-belir"
    >
      <h2 className="flex items-center gap-2 font-heading text-heading-md text-foreground before:h-5 before:w-1 before:rounded-full before:bg-primary">
        Plan karşılama oranı · {gunMetni}
      </h2>

      {sonuc.durum === "var" ? (
        <>
          <p className="font-heading text-display tabular-nums text-foreground">
            {sonuc.metin}
          </p>
          <div
            role="progressbar"
            aria-label="Plan karşılama oranı"
            aria-valuenow={sonuc.oran}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
          >
            <div
              className="h-full origin-left rounded-full bg-brand motion-safe:animate-dolum"
              style={{ width: `${Math.min(100, Math.max(0, sonuc.oran))}%` }}
            />
          </div>
          <p className="text-body-sm text-muted-foreground">
            {gunMetni} tarihine kadar teslimi planlanan {sonuc.planlanan} epic
            kartından {sonuc.kapanan} tanesi kapalı.
          </p>
        </>
      ) : (
        <>
          <p className="text-body-md text-muted-foreground">{sonuc.metin}</p>
          <p className="text-body-sm text-muted-foreground">
            {gunMetni} tarihine kadar ilk teslim hedefi olan epic kartı
            bulunmuyor.
          </p>
        </>
      )}
    </section>
  );
}
