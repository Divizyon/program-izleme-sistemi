import Link from "next/link";

import { SPRINT_PARAMETRESI } from "./liste";

export type ListeSekmesi = "tamamlanan" | "bekleyen";

export interface ListeGecisiParametreleri {
  programId: number | null;
  ekip: string | undefined;
  sprintId: number | null;
}

const SEKMELER: ReadonlyArray<{
  anahtar: ListeSekmesi;
  ad: string;
  yol: string;
}> = [
  { anahtar: "tamamlanan", ad: "Tamamlanan işler", yol: "/program/tamamlanan" },
  { anahtar: "bekleyen", ad: "Bekleyen işler", yol: "/program/bekleyen" },
];

/**
 * Tamamlanan / Bekleyen listeleri arasındaki geçiş adresi (T-57.1).
 * Aynı program, ekip ve sprint filtrelerini korur.
 */
export function listeGecisiAdresi(
  sekme: ListeSekmesi,
  { programId, ekip, sprintId }: ListeGecisiParametreleri,
): string {
  const yol =
    sekme === "tamamlanan" ? "/program/tamamlanan" : "/program/bekleyen";
  const sorgu = new URLSearchParams();
  if (programId !== null) sorgu.set("program", String(programId));
  if (ekip) sorgu.set("ekip", ekip);
  if (sprintId !== null) sorgu.set(SPRINT_PARAMETRESI, String(sprintId));
  const metin = sorgu.toString();
  return metin === "" ? yol : `${yol}?${metin}`;
}

/**
 * Tamamlanan ve bekleyen işler listeleri arasında tek tıkla sekme geçişi
 * (T-57.1, US-57). Aktif sekme `aria-current="page"` ve `bg-primary` ile
 * vurgulanır; aynı program, ekip ve sprint query param'ları korunur.
 */
export function ListeGecisi({
  aktif,
  programId,
  ekip,
  sprintId,
}: ListeGecisiParametreleri & { aktif: ListeSekmesi }) {
  return (
    <nav
      aria-label="İş listesi geçişi"
      className="inline-flex w-fit items-center gap-1 rounded-md border border-border bg-card p-1"
    >
      {SEKMELER.map(({ anahtar, ad }) => {
        const secili = anahtar === aktif;
        return (
          <Link
            key={anahtar}
            href={listeGecisiAdresi(anahtar, { programId, ekip, sprintId })}
            aria-current={secili ? "page" : undefined}
            className={
              secili
                ? "rounded-sm bg-primary px-3 py-1.5 text-body-md font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                : "rounded-sm px-3 py-1.5 text-body-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            }
          >
            {ad}
          </Link>
        );
      })}
    </nav>
  );
}
