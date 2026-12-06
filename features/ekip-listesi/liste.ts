import type { Gun } from "@/lib/devam";
import { formatTarih } from "@/lib/tarih";

// Ekip listesi ve aktif sprintleri · T-46.1 (US-46)
//
// Seçilen programdaki her ekip bir satırda: ekip adı, aktif sprintin adı, bitiş
// tarihi ve ilerleme durumu.
//
//   Program: şimdilik ortak.iterations'taki bir dönem (PO kararı bekleniyor).
//            "Programın ekipleri" kuralı yalnızca programinEkipleri()'nde; karar
//            değişirse yalnızca orası değişir.
//   Aktif sprint: ekibin işi olan sprintlerden bugünü kapsayanı. Yoksa
//            "Aktif sprint yok".
//   İlerleme: T-47.1'in Geride / Planında değeri. #57 birleşene kadar "—".

/** Program (şimdilik dönem, ortak.iterations). */
export interface Program {
  id: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

/** Ekip (ortak.squads). anahtar, görevlerdeki ekip değeriyle aynıdır (app_id). */
export interface Ekip {
  anahtar: string;
  ad: string;
}

/** Sprint (ortak.sprints). */
export interface Sprint {
  id: number;
  programId: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

/**
 * Bir ekibin bir sprintte işi var: o ekibin en az bir görevi o sprintin
 * listesinde (izleme.tasks.team + izleme.clickup_lists.sprint_id, T-15.3, T-16.2).
 */
export interface EkipSprinti {
  ekip: string;
  sprintId: number;
}

export interface EkipListesiGirdisi {
  programlar: readonly Program[];
  ekipler: readonly Ekip[];
  sprintler: readonly Sprint[];
  ekipSprintleri: readonly EkipSprinti[];
  /** Bugün (Türkiye saati), "YYYY-AA-GG". */
  bugun: Gun;
}

export interface EkipSatiri {
  anahtar: string;
  ad: string;
  /** Bugünü kapsayan sprint; yoksa null. */
  aktifSprint: { ad: string; bitis: Gun } | null;
  /** Ekranda: sprint adı ya da "Aktif sprint yok". */
  sprintMetni: string;
  /** Ekranda: "12 Aralık 2026" ya da "—". */
  bitisMetni: string;
  /** Ekranda: Geride / Planında; T-47.1 bağlanana kadar "—". */
  ilerlemeMetni: string;
}

export const AKTIF_SPRINT_YOK = "Aktif sprint yok";
const BOS = "—";

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/**
 * Programın ekipleri: programın sprintlerinde işi olan ekipler, her biri bir kez.
 * "Program ne demek" kararı değişirse yalnızca bu fonksiyon değişir.
 */
export function programinEkipleri(
  girdi: Pick<EkipListesiGirdisi, "ekipler" | "sprintler" | "ekipSprintleri">,
  programId: number,
): Ekip[] {
  const sprintler = new Set(
    girdi.sprintler.filter((s) => s.programId === programId).map((s) => s.id),
  );
  const anahtarlar = new Set(
    girdi.ekipSprintleri
      .filter((es) => sprintler.has(es.sprintId))
      .map((es) => es.ekip),
  );
  return girdi.ekipler.filter((e) => anahtarlar.has(e.anahtar));
}

/**
 * Ekibin aktif sprinti: ekibin işi olan sprintlerden bugünü kapsayanı
 * (başlangıç ve bitiş günü dahil). Birden çoksa en son başlayanı.
 */
export function aktifSprint(
  girdi: Pick<EkipListesiGirdisi, "sprintler" | "ekipSprintleri" | "bugun">,
  programId: number,
  ekip: string,
): Sprint | null {
  const ekibinSprintleri = new Set(
    girdi.ekipSprintleri
      .filter((es) => es.ekip === ekip)
      .map((es) => es.sprintId),
  );
  const adaylar = girdi.sprintler.filter(
    (s) =>
      s.programId === programId &&
      ekibinSprintleri.has(s.id) &&
      s.baslangic <= girdi.bugun &&
      girdi.bugun <= s.bitis,
  );
  return (
    adaylar.sort((a, b) => b.baslangic.localeCompare(a.baslangic))[0] ?? null
  );
}

/** Listenin satırları; ekip adına göre (Türkçe alfabe) sıralı. */
export function ekipListesi(
  girdi: EkipListesiGirdisi,
  programId: number,
): EkipSatiri[] {
  const tekil = new Map<string, Ekip>();
  for (const e of programinEkipleri(girdi, programId)) tekil.set(e.anahtar, e);

  return [...tekil.values()]
    .map((ekip) => {
      const sprint = aktifSprint(girdi, programId, ekip.anahtar);
      return {
        anahtar: ekip.anahtar,
        ad: ekip.ad,
        aktifSprint: sprint ? { ad: sprint.ad, bitis: sprint.bitis } : null,
        sprintMetni: sprint?.ad ?? AKTIF_SPRINT_YOK,
        bitisMetni: sprint ? formatTarih(`${sprint.bitis}T12:00:00Z`) : BOS,
        ilerlemeMetni: BOS,
      };
    })
    .sort((a, b) => siralama.compare(a.ad, b.ad));
}

/** Program seçicisi: en yeni program başta. */
export function programSecenekleri(programlar: readonly Program[]): Program[] {
  return [...programlar].sort((a, b) => b.baslangic.localeCompare(a.baslangic));
}

/**
 * Adresteki ?program= değerini çözer. Geçerli bir program kimliği değilse
 * bugünü kapsayan program, o da yoksa en yeni program seçilir. Program yoksa null.
 */
export function seciliProgram(
  deger: string | string[] | undefined,
  programlar: readonly Program[],
  bugun: Gun,
): Program | null {
  if (typeof deger === "string") {
    const secilen = programlar.find((p) => String(p.id) === deger);
    if (secilen) return secilen;
  }
  const secenekler = programSecenekleri(programlar);
  return (
    secenekler.find((p) => p.baslangic <= bugun && bugun <= p.bitis) ??
    secenekler[0] ??
    null
  );
}
