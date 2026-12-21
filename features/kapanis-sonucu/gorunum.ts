import { planGorunumu } from "@/lib/sprint-baslangic-plani";
import type { PlanOkumaSonucu } from "@/lib/sprint-baslangic-plani-oku";
import { kapanisGorunumu, type KapanisGorunumu } from "@/lib/sprint-kapanis";
import type { KapanisOkumaSonucu } from "@/lib/sprint-kapanis-oku";
import { sprintSonucu, type SonucBolumu } from "@/lib/sprint-sonucu";

// Kapanmış sprint sonucu ekranının ne göstereceği (T-45.2). Saf; ekran bu
// sonuca göre çizer. Dev'de gerçek sprint takvimi yok, ekran boş durum
// mesajlarıyla açılır.

export const MESAJLAR = {
  hata: "Sprint verisi okunamadı. Sayfayı yenileyip tekrar deneyin.",
  programYok: "Bugün süren bir program yok.",
  kapanmisSprintYok: "Bu programda henüz kapanmış sprint yok.",
  tabloYok: "Kapanış kaydı henüz kurulmadı.",
  kapanisOkunamadi:
    "Kapanış kaydı okunamadı. Sayfayı yenileyip tekrar deneyin.",
  planYok:
    "Bu sprintin başlangıç planı kaydı yok; plan ile kapanış karşılaştırılamıyor.",
} as const;

export type KapanisEkrani =
  | { tur: "mesaj"; metin: string }
  | {
      tur: "sonuc";
      kapanis: Extract<KapanisGorunumu, { durum: "var" }>;
      /** Plan kaydı yoksa null; ekran planYok mesajını gösterir. */
      bolumler: SonucBolumu[] | null;
    };

function guvenli<T>(f: () => T): T | null {
  try {
    return f();
  } catch {
    return null;
  }
}

export function kapanisEkrani(veri: {
  durum: "hata" | "tamam";
  programVar?: boolean;
  kapanmisSprintSayisi?: number;
  kapanis?: KapanisOkumaSonucu | null;
  plan?: PlanOkumaSonucu | null;
  sonraki?: {
    ad: string;
    plan: PlanOkumaSonucu | null;
    kapanis: KapanisOkumaSonucu | null;
  } | null;
  etiketler?: ReadonlyMap<string, readonly string[]>;
}): KapanisEkrani {
  const mesaj = (metin: string): KapanisEkrani => ({ tur: "mesaj", metin });
  if (veri.durum === "hata") return mesaj(MESAJLAR.hata);
  if (!veri.programVar) return mesaj(MESAJLAR.programYok);
  if (!veri.kapanmisSprintSayisi || !veri.kapanis)
    return mesaj(MESAJLAR.kapanmisSprintYok);
  if (veri.kapanis.durum === "tablo_yok") return mesaj(MESAJLAR.tabloYok);
  if (veri.kapanis.durum === "hata") return mesaj(MESAJLAR.kapanisOkunamadi);

  const okunan = veri.kapanis.kayit;
  const kapanis = guvenli(() => kapanisGorunumu(okunan));
  if (kapanis === null) return mesaj(MESAJLAR.kapanisOkunamadi);
  if (kapanis.durum === "veri_yok") return mesaj(kapanis.metin);

  const planOku = (s: PlanOkumaSonucu | null | undefined) => {
    if (s?.durum !== "tamam") return null;
    const kayit = s.kayit;
    const g = guvenli(() => planGorunumu(kayit));
    return g?.durum === "var" ? g.kayit : null;
  };
  const kapanisOku = (s: KapanisOkumaSonucu | null | undefined) => {
    if (s?.durum !== "tamam") return null;
    const kayit = s.kayit;
    const g = guvenli(() => kapanisGorunumu(kayit));
    return g?.durum === "var" ? g.kayit : null;
  };

  const plan = planOku(veri.plan);
  if (plan === null) return { tur: "sonuc", kapanis, bolumler: null };

  return {
    tur: "sonuc",
    kapanis,
    bolumler: sprintSonucu({
      plan,
      kapanis: kapanis.kayit,
      etiketler: veri.etiketler ?? new Map(),
      sonraki: veri.sonraki
        ? {
            ad: veri.sonraki.ad,
            plan: planOku(veri.sonraki.plan),
            kapanis: kapanisOku(veri.sonraki.kapanis),
          }
        : null,
    }),
  };
}
