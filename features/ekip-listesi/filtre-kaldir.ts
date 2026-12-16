import { SPRINT_PARAMETRESI } from "./liste";
import type { ListeSekmesi } from "./ListeGecisi";

// Filtre kaldırma adresleri · T-60.1 (US-60, AC-60.4)
//
// Tamamlanan / Bekleyen ekranında seçili ekip ve sprint filtreleri tek tek ya
// da birlikte kaldırılabilir:
// - Ekip kaldırılınca seçili sprint korunur ve aynı listede bütün ekiplerin
//   işleri görünür (deneme/ui-ux: önceden ekip listesine dönülürdü).
// - Sprint kaldırılınca seçili ekip korunur ve ekibin aktif sprinti görünür.
// - İkisi de temizlenince aynı listede aktif sprint · bütün ekipler görünür.

export interface FiltreKaldirmaGirdisi {
  /** Bu ekranın listesi: sprint kaldırılınca aynı listede kalınır. */
  sekme: ListeSekmesi;
  programId: number | null;
  ekip: string | undefined;
  sprintId: number | null;
}

export interface FiltreKaldirmaAdresleri {
  /** Ekip filtresi kalkar; sprint korunur. */
  ekipKaldir: string;
  /** Sprint filtresi kalkar; ekip korunur (aktif sprint görünür). */
  sprintKaldir: string;
  /** İkisi de kalkar. */
  temizle: string;
}

function adres(yol: string, sorgu: URLSearchParams): string {
  const metin = sorgu.toString();
  return metin === "" ? yol : `${yol}?${metin}`;
}

export function filtreKaldirmaAdresleri({
  sekme,
  programId,
  ekip,
  sprintId,
}: FiltreKaldirmaGirdisi): FiltreKaldirmaAdresleri {
  const listeYolu =
    sekme === "tamamlanan" ? "/program/tamamlanan" : "/program/bekleyen";

  const ekipKaldir = new URLSearchParams();
  if (programId !== null) ekipKaldir.set("program", String(programId));
  if (sprintId !== null) ekipKaldir.set(SPRINT_PARAMETRESI, String(sprintId));

  const sprintKaldir = new URLSearchParams();
  if (programId !== null) sprintKaldir.set("program", String(programId));
  if (ekip) sprintKaldir.set("ekip", ekip);

  const temizle = new URLSearchParams();
  if (programId !== null) temizle.set("program", String(programId));

  return {
    ekipKaldir: adres(listeYolu, ekipKaldir),
    sprintKaldir: adres(listeYolu, sprintKaldir),
    temizle: adres(listeYolu, temizle),
  };
}
