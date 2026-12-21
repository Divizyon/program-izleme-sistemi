import type { Gun } from "@/lib/devam";

import type {
  EkipKarti,
  EkipListesiGirdisi,
  EkipSprinti,
} from "@/lib/ekip-listesi";

// Veritabanı satırlarını ekip listesinin girdisine çevirir
// (lib/ekip-listesi-oku.ts okur, bu dosya çevirir; çeviri test edilebilsin
// diye ayrı). Ekip listesi ekranları ve Program İlerlemesi (E6-T02) kullanır.

export interface EkipListesiHamVerisi {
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
  /** izleme.tasks: aktif görevler. */
  gorevler: readonly {
    source_record_id: string;
    /** Kart başlığı. */
    name: string;
    parent_task_id: string | null;
    status_name: string | null;
    /** Türkiye saatine göre gün ("YYYY-AA-GG"); senkron yazar. */
    due_date: string | null;
    /** Son CLOSED zamanı (ISO); kapalı değilse ya da bilinmiyorsa null. */
    clickup_closed_at?: string | null;
    team: string | null;
    sprint_list_id: string | null;
    /** Görevin ortak sprinti (T-0.8); doluysa listeden önce gelir. */
    sprint_id?: number | null;
  }[];
}

export function ekipListesiGirdisiniKur(
  ham: EkipListesiHamVerisi,
  bugun: Gun,
  simdi: Date | string,
): EkipListesiGirdisi {
  const listedenSprinte = new Map<string, number>();
  for (const l of ham.sprintListeleri) {
    if (l.sprint_id !== null) listedenSprinte.set(l.list_id, l.sprint_id);
  }

  // Ekip × sprint çiftleri tekrarsız; kartlar plan durumu için.
  const ciftler = new Map<string, EkipSprinti>();
  const kartlar: EkipKarti[] = [];
  for (const g of ham.gorevler) {
    if (g.team === null) continue;
    const sprintId =
      g.sprint_id ??
      (g.sprint_list_id === null
        ? undefined
        : listedenSprinte.get(g.sprint_list_id));
    if (sprintId === undefined) continue; // sprinte eşlenmemiş görev
    ciftler.set(`${g.team}\u0000${sprintId}`, { ekip: g.team, sprintId });
    kartlar.push({
      id: g.source_record_id,
      baslik: g.name,
      // Üst görevi olmayan kart US kartıdır; alt görevler sayılmaz (T-53.0).
      tur: g.parent_task_id === null ? "us" : "alt_gorev",
      durum: g.status_name ?? "",
      hedefTarih: g.due_date,
      kapanisZamani: g.clickup_closed_at ?? null,
      ekip: g.team,
      sprintId,
    });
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
    kartlar,
    bugun,
    simdi,
  };
}
