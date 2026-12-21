import type { PlanOkumaSonucu } from "@/lib/sprint-baslangic-plani-oku";
import {
  planGorunumu,
  type SprintBaslangicPlani,
} from "@/lib/sprint-baslangic-plani";

// Ekranın ne göstereceği (T-41.2 · T-42.1): ya bir mesaj ya da plan kaydı.
// Saf; ekran bu sonuca göre çizer. Dev'de gerçek sprint takvimi henüz yok,
// ekran boş durum mesajlarıyla açılır.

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
  | { tur: "plan"; kayit: SprintBaslangicPlani };

export function ekranGorunumu(veri: {
  durum: "hata" | "tamam";
  programVar?: boolean;
  sprintSayisi?: number;
  sprintSecili?: boolean;
  plan?: PlanOkumaSonucu | null;
}): EkranGorunumu {
  const mesaj = (metin: string): EkranGorunumu => ({ tur: "mesaj", metin });
  if (veri.durum === "hata") return mesaj(MESAJLAR.hata);
  if (!veri.programVar) return mesaj(MESAJLAR.programYok);
  if (!veri.sprintSayisi) return mesaj(MESAJLAR.sprintYok);
  if (!veri.sprintSecili || !veri.plan) return mesaj(MESAJLAR.sprintSecilmedi);
  if (veri.plan.durum === "tablo_yok") return mesaj(MESAJLAR.tabloYok);
  if (veri.plan.durum === "hata") return mesaj(MESAJLAR.planOkunamadi);
  try {
    const gorunum = planGorunumu(veri.plan.kayit);
    return gorunum.durum === "veri_yok"
      ? mesaj(gorunum.metin)
      : { tur: "plan", kayit: gorunum.kayit };
  } catch {
    return mesaj(MESAJLAR.planOkunamadi);
  }
}
