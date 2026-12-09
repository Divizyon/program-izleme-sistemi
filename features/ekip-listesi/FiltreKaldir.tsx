import Link from "next/link";

import {
  filtreKaldirmaAdresleri,
  type FiltreKaldirmaGirdisi,
} from "./filtre-kaldir";

const BAGLANTI =
  "text-primary underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * Tamamlanan / Bekleyen ekranlarında seçili ekip ve sprint filtreleri ile
 * bunları kaldıran bağlantılar (T-60.1, AC-60.4). Ekip ve sprint seçili
 * değilse hiçbir şey göstermez.
 */
export function FiltreKaldir({
  sekme,
  programId,
  ekip,
  ekipAdi,
  sprintId,
  sprintAdi,
}: FiltreKaldirmaGirdisi & {
  /** Ekranda gösterilecek ekip adı; bilinmiyorsa ekip anahtarı yazılır. */
  ekipAdi?: string | null;
  /** Ekranda gösterilecek sprint adı. */
  sprintAdi?: string | null;
}) {
  if (!ekip && sprintId === null) return null;

  const adresler = filtreKaldirmaAdresleri({
    sekme,
    programId,
    ekip,
    sprintId,
  });

  return (
    <nav
      aria-label="Seçili filtreler"
      className="flex flex-wrap items-center gap-2 text-body-sm"
    >
      {ekip && (
        <span className="inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-1.5">
          Ekip: {ekipAdi ?? ekip}
          <Link
            href={adresler.ekipKaldir}
            aria-label="Ekip filtresini kaldır"
            className={BAGLANTI}
          >
            Kaldır
          </Link>
        </span>
      )}
      {sprintId !== null && (
        <span className="inline-flex items-center gap-2 rounded-sm border border-border bg-card px-3 py-1.5">
          Sprint: {sprintAdi ?? sprintId}
          <Link
            href={adresler.sprintKaldir}
            aria-label="Sprint filtresini kaldır"
            className={BAGLANTI}
          >
            Kaldır
          </Link>
        </span>
      )}
      {ekip && sprintId !== null && (
        <Link href={adresler.temizle} className={BAGLANTI}>
          Filtreleri temizle
        </Link>
      )}
    </nav>
  );
}
