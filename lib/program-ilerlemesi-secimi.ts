import type { Gun } from "@/lib/devam";
import {
  iterasyondanProgram,
  programKapsami,
  sprintSec,
  type Sprint,
} from "@/lib/program-secimi";
import { formatTarih } from "@/lib/tarih";

// Program İlerlemesi · E6-T01 (F6.1 AC-01, AC-05) · program, sprint ve aktif
// ekip seçimi. Ekran (features/program-ilerlemesi) ve uyarı kuralları
// (E6-T12 "Ekip dikkat") aynı seçimi kullanır; bu yüzden lib'de (Selçuk,
// 15 Aralık: lib → features içe aktarılmaz).
//
// Direktörlüğün ekipleri tek ekranda gördüğü sayfanın iskeleti. Her aktif
// ekip bir satır; Katılım, Üretim ve Gelişim sütunları bu task'ta boş gelir,
// veri E6-T02 ve E6-T03'te bağlanır.
//
//   Program: bugünkü dönem ve ona bitişik dönemlerin zinciri
//            (lib/program-secimi.ts · programKapsami; katılım ekranlarıyla aynı).
//   Sprint:  adreste ?sprint= programın sprintlerinden biriyse o; değilse
//            bugünü kapsayan sprint (aktif sprint, PO kararı 7 Aralık). İkisi de
//            yoksa sprint seçili değildir.
//   Aktif ekip: seçili sprintin günlerinde en az bir aktif katılımcısı ("uye"
//            üyeliği) olan ekip. Sprint seçili değilse bugün aktif katılımcısı
//            olan ekip (PO kararı 7 Aralık: "bugün en az bir aktif katılımcısı
//            olan ekip"; sprinte genişletilmesi öneri).

export interface Ekip {
  /** ortak.squads.id; üyelikler bu kimlikle bağlanır. */
  id: number;
  /** ortak.squads.app_id; ClickUp görevlerindeki ekip değeri (tasks.team). */
  uygulama: string | null;
  ad: string;
}

/** Bir katılımcının bir ekipteki üyeliği (ortak.squad_members, "uye" rolü). */
export interface EkipUyeligi {
  ekipId: number;
  /** joined_on; o gün ekiptedir. */
  giris: Gun;
  /** left_on; o gün artık ekipte değildir. Hâlâ ekipteyse null. */
  cikis: Gun | null;
}

export interface ProgramIlerlemesiGirdisi {
  programlar: readonly {
    id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[];
  sprintler: readonly Sprint[];
  ekipler: readonly Ekip[];
  uyelikler: readonly EkipUyeligi[];
  /** Bugün (Türkiye saati), "YYYY-AA-GG". */
  bugun: Gun;
}

export interface EkipSatiri {
  id: number;
  uygulama: string | null;
  ad: string;
}

export interface ProgramIlerlemesi {
  /** Program yoksa false; ekran "Henüz program yok." der. */
  programVar: boolean;
  /** Programın sprintleri, başlangıca göre sıralı (sprint seçicisi). */
  sprintler: Sprint[];
  /** Seçili sprint; yoksa null. */
  sprint: Sprint | null;
  /** Seçili sprint bugünü kapsıyor mu (aktif sprint). */
  aktifSprintMi: boolean;
  /** Aktif ekipler, ada göre (Türkçe alfabe) sıralı. */
  satirlar: EkipSatiri[];
}

/** Adreste sprint seçimi: ?sprint=<id>. Ekipler ekranıyla aynı ad. */
export const SPRINT_PARAMETRESI = "sprint";

export const AKTIF_SPRINT_YOK = "Aktif sprint yok";
export const EKIP_YOK_METNI = "Bu sprintte aktif ekip yok.";
export const BUGUN_EKIP_YOK_METNI = "Bugün aktif ekip yok.";
export const PROGRAM_YOK_METNI = "Henüz program yok.";

const siralayici = new Intl.Collator("tr", { sensitivity: "base" });

/** Üyelik [baslangic, bitis] aralığının en az bir gününde geçerli mi? */
function aralikta(u: EkipUyeligi, baslangic: Gun, bitis: Gun): boolean {
  // Giriş ve çıkış aynı günse kişi ekipte hiç gün geçirmemiştir.
  if (u.cikis !== null && u.cikis <= u.giris) return false;
  return u.giris <= bitis && (u.cikis === null || u.cikis > baslangic);
}

/**
 * Aktif ekipler: verilen aralığın en az bir gününde aktif katılımcısı olan
 * ekipler, ada göre sıralı. Aralık tek gün de olabilir (bugün).
 */
export function aktifEkipler(
  ekipler: readonly Ekip[],
  uyelikler: readonly EkipUyeligi[],
  baslangic: Gun,
  bitis: Gun,
): EkipSatiri[] {
  const aktif = new Set(
    uyelikler.filter((u) => aralikta(u, baslangic, bitis)).map((u) => u.ekipId),
  );
  return ekipler
    .filter((e) => aktif.has(e.id))
    .map(({ id, uygulama, ad }) => ({ id, uygulama, ad }))
    .sort((a, b) => siralayici.compare(a.ad, b.ad) || a.id - b.id);
}

/** Ekranın içeriği: program, sprint seçimi ve aktif ekipler. */
export function programIlerlemesi(
  girdi: ProgramIlerlemesiGirdisi,
  sprintParametresi: string | string[] | undefined,
): ProgramIlerlemesi {
  const kapsam = programKapsami(
    girdi.programlar.map(iterasyondanProgram),
    girdi.bugun,
  );
  if (kapsam === null) {
    return {
      programVar: false,
      sprintler: [],
      sprint: null,
      aktifSprintMi: false,
      satirlar: [],
    };
  }

  const sprintler = girdi.sprintler
    .filter((s) => kapsam.kimlikler.has(s.programId))
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic) || a.id - b.id);
  const sprint = sprintSec(sprintler, sprintParametresi, girdi.bugun);
  const aktifSprintMi =
    sprint !== null &&
    sprint.baslangic <= girdi.bugun &&
    girdi.bugun <= sprint.bitis;

  const satirlar = sprint
    ? aktifEkipler(
        girdi.ekipler,
        girdi.uyelikler,
        sprint.baslangic,
        sprint.bitis,
      )
    : aktifEkipler(girdi.ekipler, girdi.uyelikler, girdi.bugun, girdi.bugun);

  return { programVar: true, sprintler, sprint, aktifSprintMi, satirlar };
}

/** "YYYY-AA-GG" günü ekranda: "12 Aralık 2026" (öğle saatiyle, gün kaymasın). */
function gunMetni(gun: Gun): string {
  return formatTarih(`${gun}T12:00:00Z`);
}

/** Sprint seçeneğinin metni: "Sprint 3 · 1 Aralık 2026 – 14 Aralık 2026". */
export function sprintMetni(sprint: Sprint): string {
  return `${sprint.ad} · ${gunMetni(sprint.baslangic)} – ${gunMetni(sprint.bitis)}`;
}
