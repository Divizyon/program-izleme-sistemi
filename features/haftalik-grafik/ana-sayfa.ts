import "server-only";

import { cache } from "react";

import { haftalikDegisim, type DegisimSonucu } from "@/lib/degisim";
import { haftalikDevam, type HaftaNoktasi } from "@/lib/haftalik-devam";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";

import { haftalikGrafikErisimi } from "./erisim";
import { grafikVerisiniOku } from "./veri";

// Ana sayfanın (deneme/ui-ux) haftalık devam verisi: Haftalık devam kartı ve
// üstteki gösterge şeridi kullanır. Haftalık devam ekranıyla (T-30.1) aynı
// okuma ve kural; "bu hafta" = son biten hafta (T-31.0). Yalnızca toplam
// oranlar; kişi bazlı veri yok. Aynı istekte bir kez okunur (cache).

export type AnaSayfaHaftalikDevam =
  | { durum: "yetkisiz" }
  | { durum: "hata" }
  | {
      durum: "tamam";
      noktalar: HaftaNoktasi[];
      esik: number;
      /** Son biten hafta; yoksa null. */
      son: HaftaNoktasi | null;
      /** Son biten haftanın önceki haftaya göre değişimi. */
      degisim: DegisimSonucu | null;
      /** En az bir haftanın oranı var. */
      veriVar: boolean;
    };

export const anaSayfaHaftalikDevam = cache(
  async (): Promise<AnaSayfaHaftalikDevam> => {
    if (haftalikGrafikErisimi(await oturumuOku()) !== 200) {
      return { durum: "yetkisiz" };
    }
    const [veri, esik] = await Promise.all([
      grafikVerisiniOku(),
      kritikEsigiOku(),
    ]);
    if (veri === null) return { durum: "hata" };

    const noktalar = haftalikDevam(veri);
    const biten = noktalar.filter((n) => !n.devamEdiyor);
    const son = biten.at(-1) ?? null;
    const onceki = biten.at(-2) ?? null;
    return {
      durum: "tamam",
      noktalar,
      esik,
      son,
      degisim: haftalikDegisim(son?.oran ?? null, onceki?.oran ?? null),
      veriVar: noktalar.some((n) => n.oran !== null),
    };
  },
);
