import "server-only";

import { cache } from "react";

import { istanbulGunu } from "@/lib/devam";
import {
  dusukKatilimliSayisi,
  katilimToplamlari,
  type KatilimToplamlari,
} from "@/lib/etkinlik-katilim-ozeti";
import { oturumuOku } from "@/lib/oturum";

import { etkinliklerErisimi } from "./erisim";
import {
  etkinlikDurumu,
  etkinlikSirasi,
  filtrele,
  ozetEtkinligi,
  planOzeti,
  varsayilanFiltre,
  type EkranEtkinligi,
  type EtkinlikFiltresi,
  type PlanOzeti,
} from "./etkinlikler";
import { etkinliklerVerisiniOku } from "./veri";

// Ana sayfanın (deneme/ui-ux) etkinlik verisi: Etkinlikler, Etkinliklere
// katılım oranı ve Uyarılar kartları kullanır. Etkinlikler ekranının (T10.2,
// E10-T05) açılış filtresiyle: bulunulan ay, başka filtre yok. Kurallar
// ekrandakiyle aynı (plan özeti, katılım toplamları, düşük katılım eşiği).
// Yalnızca sayılar ve etkinlik adları; kişi verisi yok. Aynı istekte bir kez
// okunur (cache).

/** Yaklaşan etkinlik listesinde en çok bu kadar etkinlik. */
const YAKLASAN_SAYISI = 3;

export type AnaSayfaEtkinlikleri =
  | { durum: "yetkisiz" }
  | { durum: "hata" }
  | {
      durum: "tamam";
      /** Açılış filtresi (bulunulan ay). */
      filtre: EtkinlikFiltresi;
      plan: PlanOzeti;
      katilim: KatilimToplamlari;
      dusukKatilimli: number;
      /** Henüz gerçekleşmemiş en yakın etkinlikler (tarih sırasıyla). */
      yaklasanlar: EkranEtkinligi[];
    };

export const anaSayfaEtkinlikleri = cache(
  async (): Promise<AnaSayfaEtkinlikleri> => {
    if (etkinliklerErisimi(await oturumuOku()) !== 200) {
      return { durum: "yetkisiz" };
    }
    const veri = await etkinliklerVerisiniOku();
    if (veri.durum === "yetkisiz") return { durum: "yetkisiz" };
    if (veri.etkinlikler === null) return { durum: "hata" };

    const simdi = new Date();
    const filtre = varsayilanFiltre(istanbulGunu(simdi));
    const suzulmus = filtrele(veri.etkinlikler, filtre, simdi);
    const ozetler = suzulmus.map((e) => ozetEtkinligi(e, simdi));
    return {
      durum: "tamam",
      filtre,
      plan: planOzeti(suzulmus, simdi),
      katilim: katilimToplamlari(ozetler),
      dusukKatilimli: dusukKatilimliSayisi(ozetler),
      yaklasanlar: veri.etkinlikler
        .filter((e) => etkinlikDurumu(e, simdi) === "planlandi")
        .sort(etkinlikSirasi)
        .slice(0, YAKLASAN_SAYISI),
    };
  },
);
