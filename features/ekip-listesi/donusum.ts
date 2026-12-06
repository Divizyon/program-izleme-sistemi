import type { Gun } from "@/lib/devam";

import type { EkipListesiGirdisi, EkipSprinti } from "./liste";

// Veritabanı satırlarını ekip listesinin girdisine çevirir (veri.ts okur, bu
// dosya çevirir; çeviri test edilebilsin diye ayrı).

export interface HamVeri {
  /** ortak.iterations */
  iterasyonlar: readonly {
    id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[];
  /** ortak.squads; uygulaması olmayan squad (app_id null) görevlerle eşleşmez. */
  squadlar: readonly { app_id: string | null; name: string }[];
  /** ortak.sprints */
  sprintler: readonly {
    id: number;
    iteration_id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[];
  /** izleme.clickup_lists: ortak sprinte eşlenmiş ClickUp sprint listeleri. */
  sprintListeleri: readonly { list_id: string; sprint_id: number | null }[];
  /** izleme.tasks: aktif görevlerin ekibi ve sprint listesi. */
  gorevler: readonly { team: string | null; sprint_list_id: string | null }[];
}

export function girdiyiKur(ham: HamVeri, bugun: Gun): EkipListesiGirdisi {
  const listedenSprinte = new Map<string, number>();
  for (const l of ham.sprintListeleri) {
    if (l.sprint_id !== null) listedenSprinte.set(l.list_id, l.sprint_id);
  }

  // Ekip × sprint çiftleri, tekrarsız.
  const ciftler = new Map<string, EkipSprinti>();
  for (const g of ham.gorevler) {
    if (g.team === null || g.sprint_list_id === null) continue;
    const sprintId = listedenSprinte.get(g.sprint_list_id);
    if (sprintId === undefined) continue; // sprinte eşlenmemiş liste
    ciftler.set(`${g.team}\u0000${sprintId}`, { ekip: g.team, sprintId });
  }

  return {
    programlar: ham.iterasyonlar.map((i) => ({
      id: i.id,
      ad: i.name,
      baslangic: i.starts_on,
      bitis: i.ends_on,
    })),
    ekipler: ham.squadlar.flatMap((s) =>
      s.app_id === null ? [] : [{ anahtar: s.app_id, ad: s.name }],
    ),
    sprintler: ham.sprintler.map((s) => ({
      id: s.id,
      programId: s.iteration_id,
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    })),
    ekipSprintleri: [...ciftler.values()],
    bugun,
  };
}
