import Link from "next/link";

import {
  filtreKaldirmaAdresleri,
  type FiltreKaldirmaGirdisi,
} from "./filtre-kaldir";

const BAGLANTI =
  "text-primary underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** Seçili bir filtre: "Ekip: Günlük" ve onu kaldıran küçük × düğmesi. */
function FiltreEtiketi({
  metin,
  kaldirAdresi,
  kaldirEtiketi,
}: {
  metin: string;
  kaldirAdresi: string;
  kaldirEtiketi: string;
}) {
  return (
    <span className="inline-flex items-center overflow-hidden rounded-sm border border-border bg-muted text-body-sm text-foreground">
      <span className="px-3 py-1.5">{metin}</span>
      <Link
        href={kaldirAdresi}
        aria-label={kaldirEtiketi}
        title={kaldirEtiketi}
        className="border-l border-border px-2.5 py-1.5 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span aria-hidden="true">×</span>
      </Link>
    </span>
  );
}

/**
 * Tamamlanan / Bekleyen ekranlarında seçili ekip ve sprint filtreleri
 * (T-60.1, AC-60.4). Her filtre bir etiket olarak görünür; etiketin yanındaki
 * × o filtreyi kaldırır. Ekip ve sprint seçili değilse hiçbir şey göstermez.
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
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-label text-muted-foreground">Filtreler:</span>
      {ekip && (
        <FiltreEtiketi
          metin={`Ekip: ${ekipAdi ?? ekip}`}
          kaldirAdresi={adresler.ekipKaldir}
          kaldirEtiketi="Ekip filtresini kaldır"
        />
      )}
      {sprintId !== null && (
        <FiltreEtiketi
          metin={`Sprint: ${sprintAdi ?? sprintId}`}
          kaldirAdresi={adresler.sprintKaldir}
          kaldirEtiketi="Sprint filtresini kaldır"
        />
      )}
      {ekip && sprintId !== null && (
        <Link href={adresler.temizle} className={`text-body-sm ${BAGLANTI}`}>
          Filtreleri temizle
        </Link>
      )}
    </nav>
  );
}
