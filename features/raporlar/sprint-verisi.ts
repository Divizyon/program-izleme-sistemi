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
} from "@/lib/program-secimi";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import { sprintBaslangicPlaniniOku } from "@/lib/sprint-baslangic-plani-oku";
import { sprintKartlariniOku } from "@/lib/sprint-kartlari-oku";
import { gunlukKatiliminiOku } from "@/lib/supabase/gunluk-katilim-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";
import type { OkunanUyari } from "@/lib/uyari-kayit";

import { seciliSprint, sprintDevamOrani } from "./sprint-ozeti";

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

/**
 * Sprint başladıktan sonra plana eklenen ve plandan çıkarılan iş sayıları;
 * ilk ve güncel plan ekranıyla (T-44.2) aynı okuma ve hesap. Plan kaydı yoksa
 * ya da okunamazsa null.
 */
async function planDegisikliginiOku(
  sprintId: number,
): Promise<{ eklenen: number; cikarilan: number } | null> {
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
    return { eklenen: sonuc.eklenenSayisi, cikarilan: sonuc.cikarilanSayisi };
  } catch {
    return null;
  }
}

/**
 * Sprint tarihleriyle program geneli devam oranı. Okuma Katılım ekranınınkiyle
 * aynı (features/ekip-ozeti/veri.ts: ortak.squad_members, iterations, events,
 * gunlukKatiliminiOku; izin ve service_role depoda). Kişi düzeyi kayıtlar
 * sunucuda orana iner; ekrana yalnız oran gider. Okunamazsa null.
 */
async function devamOraniniOku(sprint: Sprint): Promise<number | null> {
  try {
    const bugun = istanbulGunu(new Date());
    const ortak = (await sunucuIstemcisi()).schema("ortak");
    const [uyelikler, programlar, olaylar, katilim] = await Promise.all([
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on"),
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      ortak.from("events").select("id, iteration_id"),
      gunlukKatiliminiOku(),
    ]);
    if (uyelikler.error || programlar.error || olaylar.error) return null;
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
    return await devamla(devam, () =>
      sprintDevamOrani(uyelikler.data, devam, sprint),
    );
  } catch {
    return null;
  }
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
