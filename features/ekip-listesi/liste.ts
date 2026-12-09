import { bugunuKapsayanSprint } from "@/lib/aktif-sprint";
import type { Gun } from "@/lib/devam";
import { isSay, type IsSayisi } from "@/lib/is-sayim";
import {
  ekipDurumu,
  ekipDurumuMetni,
  type EkipDurumu,
} from "@/lib/ekip-durumu";
import { gecikme } from "@/lib/gecikme";
import { kapsamdakiKartlar, type PlanKarti } from "@/lib/plan-durumu";
import { formatTarih } from "@/lib/tarih";

// Ekip listesi ve aktif sprintleri · T-46.1 (US-46)
//
// Seçilen programdaki her ekip bir satırda: ekip adı, aktif sprintin adı ve
// tarih aralığı (bitiş tarihi aralığın sonunda), ekip durumu ve iş sayıları.
//
//   Program: şimdilik ortak.iterations'taki bir dönem (PO kararı bekleniyor).
//            "Programın ekipleri" kuralı yalnızca programinEkipleri()'nde; karar
//            değişirse yalnızca orası değişir.
//   Aktif sprint: programın bugünü kapsayan ortak sprinti (ortak.sprints);
//            ekibin o sprintte kartı olup olmaması tanımı değiştirmez. Yoksa
//            "Aktif sprint yok" (PO kararı, Sıla Aktaş, 7 Aralık 2026;
//            AC-46.3, AC-48.3).
//   Durum (T-48.1, US-48): Geride, Planında, Veri eksik, Sprintte kart yok ya
//            da Aktif sprint yok; her ekip yalnızca birinde. Kural
//            lib/ekip-durumu.ts'te (T-47.1'in Geride / Planında kararıyla);
//            burada yeniden yazılmaz.
//   İş sayıları (T-53.1, US-53): ekibin aktif sprintindeki kartlardan
//            Tamamlanan, Bekleyen ve Toplam; sayım ortak iş sayım kuralıyla
//            (lib/is-sayim.ts, T-53.0) yapılır, burada ayrıca yazılmaz. Aktif
//            sprint yoksa sayı gösterilmez ("—"); ekibin sprintte kartı
//            yoksa 0 / 0 / 0.
//   Sprint / Ekip filtresi (T-59.1, US-59): varsayılan "Aktif sprintler"
//            (programın aktif sprinti) ve "Tüm ekipler". Tek bir sprint
//            seçilince bütün ekipler o sprintle ve o sprintin iş sayılarıyla
//            gösterilir; durum "—" olur, çünkü Geride / Planında bugüne göre
//            hesaplanır ve geçmiş bir sprintte yanıltıcı olur. Ekip seçimi
//            ortak filtreden (lib/ortak-filtre.ts, ?ekip=) gelir.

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

/** Bir ekibin bir sprintteki kartı (izleme.tasks); plan durumu bunlardan hesaplanır. */
export interface EkipKarti extends PlanKarti {
  /**
   * Kart başlığı (izleme.tasks.name); bekleyen işler (T-55.1), tamamlanan
   * işler (T-54.1) ve gecikmiş kartlar (T-51.1) listelerinde gösterilir.
   */
  baslik?: string;
  /** Son CLOSED zamanı (izleme.tasks.clickup_closed_at, ISO); yoksa null. */
  kapanisZamani?: string | null;
  ekip: string;
  sprintId: number;
}

export interface EkipListesiGirdisi {
  programlar: readonly Program[];
  ekipler: readonly Ekip[];
  sprintler: readonly Sprint[];
  ekipSprintleri: readonly EkipSprinti[];
  kartlar: readonly EkipKarti[];
  /** Bugün (Türkiye saati), "YYYY-AA-GG". */
  bugun: Gun;
  /** Şu an; gecikme hesabı için (lib/gecikme.ts). */
  simdi: Date | string;
}

export interface EkipSatiri {
  anahtar: string;
  ad: string;
  /** Gösterilen sprint: aktif sprint ya da filtrede seçilen sprint; yoksa null. */
  aktifSprint: { ad: string; baslangic: Gun; bitis: Gun } | null;
  /** Ekranda: sprint adı ya da "Aktif sprint yok". */
  sprintMetni: string;
  /** Ekranda: "7 Aralık 2026 – 20 Aralık 2026" ya da "—". */
  sprintAraligiMetni: string;
  /**
   * Aktif sprintteki iş sayıları (T-53.0 kuralı); Tamamlanan + Bekleyen =
   * Toplam. Aktif sprint yoksa null.
   */
  isSayisi: IsSayisi | null;
  /**
   * Ekip durumu (T-48.1); beş durumdan tam olarak biri. Veri eksik ve Geride
   * durumlarında ilgili kartların kimlikleri de gelir. Tek bir sprint
   * seçiliyse null (ekranda "—").
   */
  durum: EkipDurumu | null;
  /** Ekranda: "Geride", "Planında", "Veri eksik", "Sprintte kart yok", "Aktif sprint yok" ya da "—". */
  durumMetni: string;
  /** Geride ekibin en uzun gecikmesi (gün); geride değilse null (T-50.1). */
  enUzunGecikmeGunu: number | null;
}

export const AKTIF_SPRINT_YOK = "Aktif sprint yok";
export const AKTIF_SPRINTLER = "Aktif sprintler";
export const TUM_EKIPLER = "Tüm ekipler";

/** Adreste sprint seçimi: ?sprint=<id>; yoksa "Aktif sprintler". */
export const SPRINT_PARAMETRESI = "sprint";

/** Sprint filtresi: programın aktif sprinti ya da tek bir sprint. */
export type SprintSecimi = { tur: "aktif" } | { tur: "sprint"; sprint: Sprint };

export const SPRINT_SECIMI_VARSAYILAN: SprintSecimi = Object.freeze({
  tur: "aktif",
});
const BOS = "—";

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/** "YYYY-AA-GG" günü ekranda: "12 Aralık 2026" (öğle saatiyle, gün kaymasın). */
function gunMetni(gun: Gun): string {
  return formatTarih(`${gun}T12:00:00Z`);
}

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
 * Programın aktif sprinti: programın bugünü kapsayan ortak sprinti
 * (başlangıç ve bitiş günü dahil). Bütün ekipler için aynıdır; ekibin o
 * sprintte kartı olup olmaması tanımı değiştirmez (PO kararı, 7 Aralık 2026).
 * Birden çoksa en son başlayanı.
 */
export function aktifSprint(
  girdi: Pick<EkipListesiGirdisi, "sprintler" | "bugun">,
  programId: number,
): Sprint | null {
  return bugunuKapsayanSprint(
    girdi.sprintler.filter((s) => s.programId === programId),
    girdi.bugun,
  );
}

/**
 * Listenin satırları; ekip adına göre (Türkçe alfabe) sıralı. Sprint seçimi
 * verilmezse programın aktif sprinti kullanılır.
 */
export function ekipListesi(
  girdi: EkipListesiGirdisi,
  programId: number,
  sprintSecimi: SprintSecimi = SPRINT_SECIMI_VARSAYILAN,
): EkipSatiri[] {
  const tekil = new Map<string, Ekip>();
  for (const e of programinEkipleri(girdi, programId)) tekil.set(e.anahtar, e);

  const tekSprint = sprintSecimi.tur === "sprint";
  const sprint = tekSprint
    ? sprintSecimi.sprint
    : aktifSprint(girdi, programId);
  return [...tekil.values()]
    .map((ekip) => {
      const sprintKartlari = sprint
        ? girdi.kartlar.filter(
            (k) => k.ekip === ekip.anahtar && k.sprintId === sprint.id,
          )
        : [];
      const durum = tekSprint
        ? null
        : ekipDurumu(
            { aktifSprintVar: sprint !== null, kartlar: sprintKartlari },
            girdi.simdi,
          );
      let enUzunGecikmeGunu: number | null = null;
      if (durum?.durum === "geride") {
        for (const k of kapsamdakiKartlar(sprintKartlari)) {
          const sonuc = gecikme(k, girdi.simdi);
          if (sonuc.durum === "gecikmis") {
            enUzunGecikmeGunu =
              enUzunGecikmeGunu === null
                ? sonuc.gun
                : Math.max(enUzunGecikmeGunu, sonuc.gun);
          }
        }
      }
      return {
        anahtar: ekip.anahtar,
        ad: ekip.ad,
        aktifSprint: sprint
          ? { ad: sprint.ad, baslangic: sprint.baslangic, bitis: sprint.bitis }
          : null,
        sprintMetni: sprint?.ad ?? AKTIF_SPRINT_YOK,
        sprintAraligiMetni: sprint
          ? `${gunMetni(sprint.baslangic)} – ${gunMetni(sprint.bitis)}`
          : BOS,
        isSayisi: sprint ? isSay(sprintKartlari) : null,
        durum,
        durumMetni: durum ? ekipDurumuMetni(durum) : BOS,
        enUzunGecikmeGunu,
      };
    })
    .sort((a, b) => siralama.compare(a.ad, b.ad));
}

/**
 * Ekip filtresinden sonra görünen satırlar. Seçili ekip yoksa (Tüm ekipler)
 * hepsi. Durum özeti bu satırlardan hesaplanır; böylece durum sayılarının
 * toplamı listedeki ekip sayısına eşit kalır (AC-48.1).
 */
export function gorunenSatirlar(
  satirlar: readonly EkipSatiri[],
  seciliEkipAdlari: readonly string[],
): EkipSatiri[] {
  if (seciliEkipAdlari.length === 0) return [...satirlar];
  const secili = new Set(seciliEkipAdlari);
  return satirlar.filter((s) => secili.has(s.ad));
}

/**
 * Sprint ve ekip seçimine göre görünen satırlar (T-60.1, US-60). Ekip seçiliyse
 * yalnızca seçilen ekipler; o sprintte kartı olmayan seçili ekip 0 sayılarla
 * kalır (AC-60.3). Yalnızca sprint seçiliyse o sprinte katılan ekipler
 * (AC-60.1). İkisi de seçili değilse programın bütün ekipleri.
 */
export function kapsamSatirlari(
  girdi: Pick<EkipListesiGirdisi, "ekipSprintleri">,
  satirlar: readonly EkipSatiri[],
  sprintSecimi: SprintSecimi,
  seciliEkipAdlari: readonly string[],
): EkipSatiri[] {
  if (seciliEkipAdlari.length > 0 || sprintSecimi.tur === "aktif") {
    return gorunenSatirlar(satirlar, seciliEkipAdlari);
  }
  const katilanlar = new Set(
    girdi.ekipSprintleri
      .filter((es) => es.sprintId === sprintSecimi.sprint.id)
      .map((es) => es.ekip),
  );
  return satirlar.filter((s) => katilanlar.has(s.anahtar));
}

/** Sprint seçicisinin seçenekleri: programın sprintleri, en yeni başta. */
export function sprintSecenekleri(
  girdi: Pick<EkipListesiGirdisi, "sprintler">,
  programId: number,
): Sprint[] {
  return girdi.sprintler
    .filter((s) => s.programId === programId)
    .sort((a, b) => b.baslangic.localeCompare(a.baslangic));
}

/**
 * Adresteki ?sprint= değerini çözer. Programın sprintlerinden birinin kimliği
 * değilse (yoksa, bozuksa, başka programınsa) "Aktif sprintler".
 */
export function sprintSecimiOku(
  deger: string | string[] | undefined,
  girdi: Pick<EkipListesiGirdisi, "sprintler">,
  programId: number,
): SprintSecimi {
  if (typeof deger !== "string") return SPRINT_SECIMI_VARSAYILAN;
  const sprint = sprintSecenekleri(girdi, programId).find(
    (s) => String(s.id) === deger,
  );
  return sprint ? { tur: "sprint", sprint } : SPRINT_SECIMI_VARSAYILAN;
}

/**
 * Ekrandaki sayıların kapsamı: "Aktif sprintler · Tüm ekipler" ya da
 * "Sprint 6 · Program İzleme, Günlük". Seçili ekip yoksa Tüm ekipler.
 */
export function kapsamMetni(
  sprintSecimi: SprintSecimi,
  seciliEkipler: readonly string[],
): string {
  const sprint =
    sprintSecimi.tur === "aktif" ? AKTIF_SPRINTLER : sprintSecimi.sprint.ad;
  const ekipler =
    seciliEkipler.length === 0 ? TUM_EKIPLER : seciliEkipler.join(", ");
  return `${sprint} · ${ekipler}`;
}

/**
 * Program seçicisi: en yeni program başta. Başlangıç günü aynı olanlarda
 * bitişi daha geç olan, o da aynıysa kimliği büyük olan önce gelir; böylece
 * bugünü kapsayan birden çok program varsa (ör. seed ve gerçek takvim)
 * varsayılan seçim kısa seed programına değil gerçek programa düşer.
 */
export function programSecenekleri(programlar: readonly Program[]): Program[] {
  return [...programlar].sort(
    (a, b) =>
      b.baslangic.localeCompare(a.baslangic) ||
      b.bitis.localeCompare(a.bitis) ||
      b.id - a.id,
  );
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
