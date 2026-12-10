import {
  ilkGuncelPlan,
  type GuncelSprintKarti,
  type IlkGuncelPlan,
} from "@/lib/ilk-guncel-plan";
import type { PlanOkumaSonucu } from "@/lib/sprint-baslangic-plani-oku";
import { planGorunumu } from "@/lib/sprint-baslangic-plani";

// Ekranın ne göstereceği (T-44.1): ya bir mesaj ya da ilk / güncel plan.
// Saf; ekran bu sonuca göre çizer. Mesajlar başlangıç planı ekranıyla aynı.

export const MESAJLAR = {
  hata: "Plan verisi okunamadı. Sayfayı yenileyip tekrar deneyin.",
  programYok: "Bugün süren bir program yok.",
  sprintYok: "Bu programda sprint tanımlı değil.",
  sprintSecilmedi: "Bugünü kapsayan sprint yok. Listeden bir sprint seçin.",
  tabloYok: "Başlangıç planı kaydı henüz kurulmadı.",
  planOkunamadi: "Başlangıç planı okunamadı. Sayfayı yenileyip tekrar deneyin.",
  epicYok:
    "Plandaki kartların hiçbirinde epic etiketi yok; plan epic'lere göre gösterilir.",
} as const;

export type EkranGorunumu =
  | { tur: "mesaj"; metin: string }
  | { tur: "plan"; kayitZamani: string; plan: IlkGuncelPlan };

export function ekranGorunumu(veri: {
  durum: "hata" | "tamam";
  programVar?: boolean;
  sprintSayisi?: number;
  sprintSecili?: boolean;
  plan?: PlanOkumaSonucu | null;
  etiketler?: ReadonlyMap<string, readonly string[]>;
  guncelTarihler?: ReadonlyMap<string, string | null>;
  guncelKartlar?: readonly GuncelSprintKarti[] | null;
}): EkranGorunumu {
  const mesaj = (metin: string): EkranGorunumu => ({ tur: "mesaj", metin });
  if (veri.durum === "hata") return mesaj(MESAJLAR.hata);
  if (!veri.programVar) return mesaj(MESAJLAR.programYok);
  if (!veri.sprintSayisi) return mesaj(MESAJLAR.sprintYok);
  if (!veri.sprintSecili || !veri.plan) return mesaj(MESAJLAR.sprintSecilmedi);
  if (veri.plan.durum === "tablo_yok") return mesaj(MESAJLAR.tabloYok);
  if (veri.plan.durum === "hata") return mesaj(MESAJLAR.planOkunamadi);
  let gorunum;
  try {
    gorunum = planGorunumu(veri.plan.kayit);
  } catch {
    return mesaj(MESAJLAR.planOkunamadi);
  }
  if (gorunum.durum === "veri_yok") return mesaj(gorunum.metin);
  const plan = ilkGuncelPlan(
    gorunum.kayit,
    veri.etiketler ?? new Map(),
    veri.guncelTarihler ?? new Map(),
    veri.guncelKartlar ?? null,
  );
  if (plan.epicler.length === 0) return mesaj(MESAJLAR.epicYok);
  return { tur: "plan", kayitZamani: gorunum.kayit.kayitZamani, plan };
}
