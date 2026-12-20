import "server-only";

import { istanbulGunu, type Gun } from "@/lib/devam";
import { tamamlandiMi } from "@/lib/is-sayim";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
} from "@/lib/program-ekipleri";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";
import {
  squadIlerlemesi,
  type SprintHaftasi,
  type SquadIlerlemesi,
} from "@/lib/sprint-squad-ilerlemesi";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Sprint ilerlemesi V1 ve Sprint sonucu V1'in verisi. Kullanıcının
// oturumuyla (RLS) okunur; kişisel veri yok (görev verisi), erişim kaydı
// gerekmez. Sprintler programın iterasyonlarının sprintleri (ortak.sprints;
// Demo sprintleri programın zincirinde olmadığı için girmez), ekipler
// app_id'si dolu squad'lar.

const SAYFA = 1000;

export type SquadIlerlemeVerisi =
  | { durum: "hata" }
  | { durum: "program_yok" }
  | {
      durum: "tamam";
      bugun: Gun;
      haftalar: SprintHaftasi[];
      squadlar: SquadIlerlemesi[];
    };

export async function squadIlerlemeVerisiniOku(): Promise<SquadIlerlemeVerisi> {
  const bugun = istanbulGunu(new Date());
  const supabase = await sunucuIstemcisi();
  const ortak = supabase.schema("ortak");
  const [iterasyonlar, sprintler, ekipler] = await Promise.all([
    ortak.from("iterations").select("id, name, starts_on, ends_on"),
    ortak.from("sprints").select("id, name, iteration_id, starts_on, ends_on"),
    ortak.from("squads").select(PROGRAM_EKIBI_KOLONLARI).order("id"),
  ]);
  if (iterasyonlar.error || sprintler.error || ekipler.error) {
    return { durum: "hata" };
  }
  const kapsam = programKapsami(
    iterasyonlar.data.map(iterasyondanProgram),
    bugun,
  );
  if (kapsam === null) return { durum: "program_yok" };

  const haftalar: SprintHaftasi[] = sprintler.data
    .filter(
      (s) => s.iteration_id !== null && kapsam.kimlikler.has(s.iteration_id),
    )
    .sort((a, b) => a.starts_on.localeCompare(b.starts_on) || a.id - b.id)
    .map((s) => ({
      id: s.id,
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    }));

  const kartlar = [];
  if (haftalar.length > 0) {
    for (let bas = 0; ; bas += SAYFA) {
      const sayfa = await supabase
        .schema("izleme")
        .from("tasks")
        .select(
          "source_record_id, team, sprint_id, status_name, clickup_done_at, clickup_closed_at",
        )
        .eq("is_active", true)
        .eq("archived", false)
        .is("parent_task_id", null)
        .in(
          "sprint_id",
          haftalar.map((h) => h.id),
        )
        .order("source_record_id")
        .range(bas, bas + SAYFA - 1);
      if (sayfa.error) return { durum: "hata" };
      for (const t of sayfa.data) {
        const an = t.clickup_done_at ?? t.clickup_closed_at;
        kartlar.push({
          ekip: t.team,
          sprintId: t.sprint_id!,
          tamamlandi: tamamlandiMi(t.status_name ?? ""),
          bitisGunu: an ? istanbulGunu(new Date(an)) : null,
        });
      }
      if (sayfa.data.length < SAYFA) break;
    }
  }

  const squadlar = programEkipleri(ekipler.data).map((e) => ({
    id: e.id,
    ad: e.name,
    appId: e.app_id!,
  }));
  return {
    durum: "tamam",
    bugun,
    haftalar,
    squadlar: squadIlerlemesi(haftalar, squadlar, kartlar),
  };
}
