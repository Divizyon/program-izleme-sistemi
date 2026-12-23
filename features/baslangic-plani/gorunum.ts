import { iterasyonAdi } from "@/lib/sprint-squad-ilerlemesi";
import type { Program, Sprint } from "@/lib/program-secimi";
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
  sprintYok: "Bu programda iterasyon tanımlı değil.",
  sprintSecilmedi:
    "Bugünü kapsayan iterasyon yok. Listeden bir iterasyon seçin.",
  tabloYok: "Başlangıç planı kaydı henüz kurulmadı.",
  planOkunamadi: "Başlangıç planı okunamadı. Sayfayı yenileyip tekrar deneyin.",
  epicYok:
    "Plandaki kartların hiçbirinde epic etiketi yok; plan epiclere göre gösterilir.",
} as const;

/**
 * Bu ekranda dönemler sprint değil iterasyon adıyla görünür (PO, 22 Aralık);
 * takvimde her iterasyonun tek sprinti var. Bir iterasyonda birden çok sprint
 * olursa adlar karışmasın diye sprintin numarası kalır ("Sprint 3" → "İterasyon 3").
 */
export function iterasyonAdiyla(
  sprintler: readonly Sprint[],
  iterasyonlar: readonly Pick<Program, "id" | "ad">[],
): Sprint[] {
  const adlar = new Map(iterasyonlar.map((i) => [i.id, i.ad]));
  return sprintler.map((s) => {
    const tek =
      sprintler.filter((d) => d.programId === s.programId).length === 1;
    const ad = (tek ? adlar.get(s.programId) : undefined) ?? s.ad;
    return { ...s, ad: iterasyonAdi(ad) };
  });
}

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
