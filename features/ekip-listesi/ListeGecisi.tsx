import Link from "next/link";

import { KayanSecim } from "@/components/KayanSecim";

import { SPRINT_PARAMETRESI } from "./liste";
import type { ListeSayilari } from "./sayilar";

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
 * (T-57.1, US-57). Aktif sekme `aria-current="page"` ve `bg-nav-active` (marka %16) ile
 * vurgulanır; aynı program, ekip ve sprint query param'ları korunur.
 * `sayilar` verilirse her sekmenin yanında o listenin iş sayısı görünür
 * (T-60.1, AC-60.2); iki sayı da 0 olabilir (AC-60.3).
 */
export function ListeGecisi({
  aktif,
  programId,
  ekip,
  sprintId,
  sayilar = null,
}: ListeGecisiParametreleri & {
  aktif: ListeSekmesi;
  sayilar?: ListeSayilari | null;
}) {
  return (
    <KayanSecim
      aria-label="İş listesi geçişi"
      tusSinifi="bg-nav-active shadow-card"
      className="inline-flex w-fit items-center gap-1 rounded-full bg-muted p-1 motion-safe:animate-belir"
    >
      {SEKMELER.map(({ anahtar, ad }) => {
        const secili = anahtar === aktif;
        return (
          <Link
            key={anahtar}
            href={listeGecisiAdresi(anahtar, { programId, ekip, sprintId })}
            aria-current={secili ? "page" : undefined}
            className={`inline-flex h-8 items-center rounded-full px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
              secili
                ? "bg-nav-active font-semibold text-foreground shadow-card"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
            }`}
          >
            {ad}
            {sayilar && (
              <span className="ms-1.5 tabular-nums">({sayilar[anahtar]})</span>
            )}
          </Link>
        );
      })}
    </KayanSecim>
  );
}
