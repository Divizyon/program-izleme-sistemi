import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { devamla } from "@/lib/devam-sayilari";
import { devamGirdisiniKur } from "@/lib/ekip-devam-girdisi";
import { ekipListesiVerisiniOku } from "@/lib/ekip-listesi-oku";
import type { EkipListesiGirdisi, Sprint } from "@/lib/ekip-listesi";
import { ilkGuncelPlan } from "@/lib/ilk-guncel-plan";
import { planKartBilgileriniOku } from "@/lib/plan-kartlari-oku";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
  type Program,
} from "@/lib/program-secimi";
import { programEkipleri, programUyelikleri } from "@/lib/program-ekipleri";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import { sprintBaslangicPlaniniOku } from "@/lib/sprint-baslangic-plani-oku";
import {
  sprintKartlariniOku,
  type SprintKartlari,
} from "@/lib/sprint-kartlari-oku";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";
import type { OkunanUyari } from "@/lib/uyari-kayit";

import {
  raporSprintleri,
  seciliSprint,
  sprintEkipDevamlari,
} from "./sprint-ozeti";

// Sprint özetinin verisi (E9-T04). Hepsi kullanıcının oturumuyla, RLS altında
// okunur; uyarılar E7'nin deposundan, kendi izin kontrolüyle. Kişi verisi
// okunmaz. Sprint seçilmediyse yalnız sprint listesi okunur.

export interface SprintOzetiVerisi {
  /** Okunamazsa boş: ekran sprint listesini boş gösterir. */
  sprintler: Sprint[];
  sprint: Sprint | null;
  uretim: EkipListesiGirdisi | null;
  planDegisikligi: { eklenen: number; cikarilan: number } | null;
  uyarilar: OkunanUyari[] | null;
  devamOrani: number | null;
}

export async function sprintleriOku(): Promise<Sprint[]> {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("sprints")
      .select("id, iteration_id, name, starts_on, ends_on");
    if (error || !data) return [];
    return data.map((s) => ({
      id: s.id,
      programId: s.iteration_id,
      ad: s.name,
      baslangic: s.starts_on,
      bitis: s.ends_on,
    }));
  } catch {
    return [];
  }
}

/** ortak.iterations dönemleri; okunamazsa boş (sprint raporu boş görünür). */
async function programlariOku(): Promise<Program[]> {
  try {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("iterations")
      .select("id, name, starts_on, ends_on");
    if (error || !data) return [];
    return data.map(iterasyondanProgram);
  } catch {
    return [];
  }
}

export interface SprintPlanSayilari {
  /** Sprint başındaki plandaki kart sayısı (plan kaydı, T-41.1). */
  baslangic: number;
  eklenen: number;
  cikarilan: number;
}

/**
 * Sprint başındaki plan ve sonradan eklenen / plandan çıkarılan iş sayıları;
 * ilk ve güncel plan ekranıyla (T-44.2) aynı okuma ve hesap. Plan kaydı yoksa
 * ya da okunamazsa null.
 */
async function planSayilariniOku(
  sprintId: number,
): Promise<SprintPlanSayilari | null> {
  try {
    const plan = await sprintBaslangicPlaniniOku(sprintId);
    if (plan.durum !== "tamam") return null;
    const gorunum = planGorunumu(plan.kayit);
    if (gorunum.durum !== "var") return null;
    const supabase = await sunucuIstemcisi();
    const [bilgiler, bugunku] = await Promise.all([
      planKartBilgileriniOku(
        supabase,
        gorunum.kayit.epicler.map((e) => e.id),
      ),
      sprintKartlariniOku(supabase, sprintId),
    ]);
    if (bilgiler === null || bugunku === null) return null;
    // Sonradan eklenen kart da epic'ine bağlansın diye iki küme birleşir.
    const etiketler = new Map(bilgiler.etiketler);
    for (const [id, liste] of bugunku.etiketler) {
      if (!etiketler.has(id)) etiketler.set(id, liste);
    }
    const sonuc = ilkGuncelPlan(
      gorunum.kayit,
      etiketler,
      bilgiler.guncelTarihler,
      bugunku.kartlar,
    );
    return {
      // Satırlar planlı, çıkarılan ve sonradan eklenen kartlardır; sonradan
      // eklenenler sprint başındaki planda yoktu.
      baslangic: sonuc.kartSayisi - sonuc.eklenenSayisi,
      eklenen: sonuc.eklenenSayisi,
      cikarilan: sonuc.cikarilanSayisi,
    };
  } catch {
    return null;
  }
}

/** Sprint özeti için: yalnız eklenen ve çıkarılan sayıları. */
async function planDegisikliginiOku(
  sprintId: number,
): Promise<{ eklenen: number; cikarilan: number } | null> {
  const sayilar = await planSayilariniOku(sprintId);
  return sayilar && { eklenen: sayilar.eklenen, cikarilan: sayilar.cikarilan };
}

export interface SprintDevamlari {
  program: number | null;
  /** Ekip anahtarı (ortak.squads.app_id, görevlerdeki ekip değeri) → oran. */
  ekipler: Map<string, number | null>;
}

/**
 * Sprint tarihleriyle ekip ekip ve program geneli devam oranı. Okuma Katılım
 * ekranınınkiyle aynı (features/ekip-ozeti/veri.ts: ortak.squad_members,
 * iterations, events, gunlukKatiliminiOku; izin ve service_role depoda).
 * Kişi düzeyi kayıtlar sunucuda orana iner; ekrana yalnız oranlar gider.
 * Okunamazsa null.
 */
async function sprintDevamlariniOku(
  sprint: Sprint,
): Promise<SprintDevamlari | null> {
  try {
    const bugun = istanbulGunu(new Date());
    const ortak = (await sunucuIstemcisi()).schema("ortak");
    const [uyelikler, programlar, olaylar, squadlar, katilim] =
      await Promise.all([
        ortak
          .from("squad_members")
          .select("squad_id, user_id, member_role, joined_on, left_on"),
        ortak.from("iterations").select("id, name, starts_on, ends_on"),
        ortak.from("events").select("id, iteration_id"),
        ortak.from("squads").select("id, app_id"),
        gunlukKatiliminiOku(),
      ]);
    if (uyelikler.error || programlar.error || olaylar.error || squadlar.error)
      return null;
    // Görünüm yoksa ya da izin yoksa veri gelmemiştir: "Veri yok".
    if (katilim.durum !== "tamam") return null;
    const kapsam = programKapsami(
      programlar.data.map(iterasyondanProgram),
      bugun,
    );
    const devam = devamGirdisiniKur(
      katilim,
      bugun,
      programEtkinlikleri(kapsam, olaylar.data),
    );
    if (devam === null) return null;
    const sonuc = await devamla(devam, () =>
      // Program ortalaması yalnız program ekiplerinden (app_id'si boş Demo/Seed ekipleri girmez).
      sprintEkipDevamlari(
        programUyelikleri(uyelikler.data, programEkipleri(squadlar.data)),
        devam,
        sprint,
      ),
    );
    const ekipler = new Map<string, number | null>();
    for (const s of squadlar.data) {
      if (s.app_id !== null && sonuc.ekipler.has(s.id))
        ekipler.set(s.app_id, sonuc.ekipler.get(s.id) ?? null);
    }
    return { program: sonuc.program, ekipler };
  } catch {
    return null;
  }
}

async function devamOraniniOku(sprint: Sprint): Promise<number | null> {
  return (await sprintDevamlariniOku(sprint))?.program ?? null;
}

export async function sprintOzetiVerisiniOku(
  parametre: string | string[] | undefined,
): Promise<SprintOzetiVerisi> {
  const sprintler = await sprintleriOku();
  const sprint = seciliSprint(parametre, sprintler);
  const bos = {
    sprintler,
    sprint,
    uretim: null,
    planDegisikligi: null,
    uyarilar: null,
    devamOrani: null,
  };
  // Seçilmemiş ya da başlamamış sprintte özet yok; veri okunmaz.
  if (sprint === null || sprint.baslangic > istanbulGunu(new Date()))
    return bos;

  const [uretim, planDegisikligi, uyari, devamOrani] = await Promise.all([
    ekipListesiVerisiniOku(),
    planDegisikliginiOku(sprint.id),
    uyarilariOku(),
    devamOraniniOku(sprint),
  ]);
  return {
    ...bos,
    uretim,
    planDegisikligi,
    devamOrani,
    uyarilar: uyari.durum === "tamam" ? [...uyari.acik, ...uyari.gecmis] : null,
  };
}

export interface SprintRaporuVerisi {
  /** Bugünkü programın başlamış sprintleri, en yenisi önce; okunamazsa boş. */
  sprintler: Sprint[];
  /** Gösterilen sprint; programda başlamış sprint yoksa null. */
  sprint: Sprint | null;
  uretim: EkipListesiGirdisi | null;
  plan: SprintPlanSayilari | null;
  /** Sprintin bugünkü kartları ve etiketleri (epic kırılımı için). */
  kartlar: SprintKartlari | null;
  devam: SprintDevamlari | null;
}

/**
 * Raporlar · Sprint raporu V1'in verisi. Sprint adresten (?sprint=) seçilir;
 * seçilmediyse ya da başlamamışsa başlamış en son sprint gösterilir. Hepsi
 * kullanıcının oturumuyla, RLS altında; bağımsız okumalar aynı anda.
 */
export async function sprintRaporuVerisiniOku(
  parametre: string | string[] | undefined,
): Promise<SprintRaporuVerisi> {
  const bugun = istanbulGunu(new Date());
  const [tumSprintler, programlar] = await Promise.all([
    sprintleriOku(),
    programlariOku(),
  ]);
  // Yalnız bugünkü programın başlamış sprintleri (Demo/Seed dönemleri girmez).
  const sprintler = raporSprintleri(tumSprintler, programlar, bugun);
  const sprint = seciliSprint(parametre, sprintler) ?? sprintler[0] ?? null;
  const bos = {
    sprintler,
    sprint,
    uretim: null,
    plan: null,
    kartlar: null,
    devam: null,
  };
  if (sprint === null) return bos;

  const [uretim, plan, kartlar, devam] = await Promise.all([
    ekipListesiVerisiniOku(),
    planSayilariniOku(sprint.id),
    sunucuIstemcisi()
      .then((s) => sprintKartlariniOku(s, sprint.id))
      .catch(() => null),
    sprintDevamlariniOku(sprint),
  ]);
  return { ...bos, uretim, plan, kartlar, devam };
}
