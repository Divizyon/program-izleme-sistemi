import "server-only";

import { cache } from "react";

import { ORTAK_FILTRE_VARSAYILAN } from "@/lib/ortak-filtre";
import { oturumuOku } from "@/lib/oturum";
import { gunlukTalepVerisiniGetir } from "@/lib/supabase/gunluk-talep-deposu";

import { gunlukAktiflikErisimi } from "./erisim";
import { talepGorunumu, type TalepGorunumu } from "./talep-sayilari";

// Ana sayfanın (deneme/ui-ux) destek talebi verisi: Destek yanıt süresi kartı
// ve üstteki gösterge şeridi kullanır. Günlük aktifliği ekranının talep
// bölümüyle (E4-T03) aynı okuma ve kural; yalnızca Destek türü, Tüm program
// aralığı. Yalnızca sayılar ve süreler; talep içeriği ve sahibi yok. Aynı
// istekte bir kez okunur (cache).

export type AnaSayfaDestekTalepleri =
  | { durum: "yetkisiz" }
  | { durum: "hata" }
  | { durum: "tamam"; gorunum: TalepGorunumu };

export const anaSayfaDestekTalepleri = cache(
  async (): Promise<AnaSayfaDestekTalepleri> => {
    if (gunlukAktiflikErisimi(await oturumuOku()) !== 200) {
      return { durum: "yetkisiz" };
    }
    const okuma = await gunlukTalepVerisiniGetir();
    if (okuma.durum === "yetkisiz") return { durum: "yetkisiz" };
    if (okuma.durum !== "tamam") return { durum: "hata" };
    return {
      durum: "tamam",
      gorunum: talepGorunumu(okuma, "destek", ORTAK_FILTRE_VARSAYILAN.tarih),
    };
  },
);
