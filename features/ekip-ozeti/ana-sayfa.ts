import "server-only";

import { cache } from "react";

import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { devamla } from "@/lib/devam-sayilari";
import { oturumuOku } from "@/lib/oturum";

import { ekipOzetiErisimi } from "./erisim";
import { durumluEkipOzeti, type DurumluEkipOzetiSatiri } from "./ozet";
import { ekipOzetiVerisiniOku } from "./veri";

// Ana sayfanın (deneme/ui-ux) ekip özeti verisi: Ekiplerin durumu, Sprint
// özeti ve Uyarılar kartları kullanır. Ekip özeti ekranıyla (T-20.1) aynı
// okuma ve kurallar (durum T-26.1, haftalık değişim T-31.0, sürekli düşüş
// T-33.1); filtre yok. Ekip düzeyi; katılımcı bazlı veri yok. Aynı istekte
// bir kez okunur (cache).

export type AnaSayfaEkipOzeti =
  | { durum: "yetkisiz" }
  | { durum: "hata" }
  | { durum: "tamam"; esik: number; satirlar: DurumluEkipOzetiSatiri[] };

export const anaSayfaEkipOzeti = cache(async (): Promise<AnaSayfaEkipOzeti> => {
  if (ekipOzetiErisimi(await oturumuOku()) !== 200) {
    return { durum: "yetkisiz" };
  }
  const [veri, esik] = await Promise.all([
    ekipOzetiVerisiniOku(),
    kritikEsigiOku(),
  ]);
  if (veri === null) return { durum: "hata" };
  return {
    durum: "tamam",
    esik,
    satirlar: await devamla(veri.devam, () => durumluEkipOzeti(veri, esik)),
  };
});
