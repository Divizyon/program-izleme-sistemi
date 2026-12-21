import "server-only";

import { cache } from "react";

import type { Gun } from "@/lib/devam";
import {
  donemSprintHaritasi,
  ekipGelisimIsaretleri,
  gelisimIsaretSprinti,
  gelisimNedeni,
  isaretlilerUstte,
  katilimNedeni,
  uretimNedeni,
  type DikkatNedeni,
} from "@/lib/dikkat-isaretleri";
import { ilerlemeIsaretleriniOku } from "@/lib/ilerleme-isareti-oku";
import { kritikEsigiOku } from "@/lib/kritik-esik-oku";
import { oturumuOku } from "@/lib/oturum";
import { ekipSutunlari, type EkipSutunlari } from "@/lib/program-ilerlemesi";
import { ilerlemeKaynaklariniOku } from "@/lib/program-ilerlemesi-oku";
import type { Sprint } from "@/lib/program-secimi";
import { gelisimDonemleriniGetir } from "@/lib/supabase/gelisim-deposu";

import { programIlerlemesiErisimi } from "./erisim";
import { programIlerlemesi } from "@/lib/program-ilerlemesi-secimi";
import { devamla } from "@/lib/devam-sayilari";
import { programIlerlemesiVerisiniOku } from "@/lib/program-ilerlemesi-secimi-oku";

// Ana sayfanın (deneme/ui-ux) Program İlerlemesi verisi: Sprint özeti, Sprint
// işleri, Uyarılar ve Ekiplerin durumu kartları buradan beslenir.
//
// Program İlerlemesi ekranıyla (E6-T01…T05) aynı okuma ve kurallar, ekranın
// varsayılanıyla (aktif sprint). Yalnızca ekip düzeyi sayılar ve dikkat
// nedenleri döner; kişi bazlı veri yok, erişim kaydı gerekmez
// (docs/kurallar/dikkat-isaretleri.md). Aynı istekte birden çok kart çağırsa
// da bir kez okunur (cache).

export interface AnaSayfaEkibi {
  /** ortak.squads.id */
  id: number;
  ad: string;
  sutunlar: EkipSutunlari | null;
  /** Dikkat nedenleri (Katılım: Kritik, Üretim: Geride, Gelişim …). */
  nedenler: DikkatNedeni[];
}

export type AnaSayfaIlerlemesi =
  | { durum: "yetkisiz" }
  | { durum: "hata" }
  | {
      durum: "tamam";
      programVar: boolean;
      /** Seçili sprint: aktif sprint; yoksa ekranın seçtiği sprint ya da null. */
      sprint: Sprint | null;
      aktifSprintMi: boolean;
      bugun: Gun;
      kritikEsik: number;
      /** Aktif ekipler; dikkat işaretli olanlar üstte (AC-02). */
      ekipler: AnaSayfaEkibi[];
    };

export const anaSayfaIlerlemesi = cache(
  async (): Promise<AnaSayfaIlerlemesi> => {
    if (programIlerlemesiErisimi(await oturumuOku()) !== 200) {
      return { durum: "yetkisiz" };
    }

    const [veri, { kaynaklar }, kritikEsik, ilerlemeVerisi] = await Promise.all(
      [
        programIlerlemesiVerisiniOku(),
        ilerlemeKaynaklariniOku(),
        kritikEsigiOku(),
        // E5-T06'nın işaretleri; veri bağlanana kadar null (E5-T04).
        ilerlemeIsaretleriniOku(),
      ],
    );
    if (veri === null) return { durum: "hata" };

    const ilerleme = programIlerlemesi(veri, undefined);
    const { sprint } = ilerleme;

    // Gelişim işareti yalnızca E5-T06'nın verisi varken okunur; yokken
    // ekranda da gelişim nedeni çıkmaz.
    const gelisim =
      ilerlemeVerisi && sprint && ilerleme.satirlar.length > 0
        ? await gelisimDonemleriniGetir(
            ilerleme.sprintler
              .filter((s) => s.baslangic <= sprint.baslangic)
              .map((s) => s.id),
          )
        : null;
    const gelisimIsaretleri =
      ilerlemeVerisi && sprint && gelisim?.durum === "tamam"
        ? ekipGelisimIsaretleri(
            ilerlemeVerisi,
            gelisimIsaretSprinti(
              sprint,
              ilerleme.aktifSprintMi,
              ilerleme.sprintler,
              gelisim.satirlar,
            ),
            ilerleme.satirlar,
            donemSprintHaritasi(gelisim.satirlar),
          )
        : null;

    const sutunlar = await devamla(
      kaynaklar.katilim?.devam,
      () =>
        new Map(
          ilerleme.satirlar.map((e) => [
            e.id,
            sprint ? ekipSutunlari(kaynaklar, e, sprint) : null,
          ]),
        ),
    );
    const nedenler = new Map<number, DikkatNedeni[]>();
    for (const [ekipId, s] of sutunlar) {
      nedenler.set(
        ekipId,
        [
          s?.katilim.durum === "var"
            ? katilimNedeni(s.katilim.oran, kritikEsik)
            : null,
          s?.uretim.durum === "var" ? uretimNedeni(s.uretim.ekipDurumu) : null,
          gelisimNedeni(gelisimIsaretleri?.sayimlar.get(ekipId)),
        ].filter((n): n is DikkatNedeni => n !== null),
      );
    }

    return {
      durum: "tamam",
      programVar: ilerleme.programVar,
      sprint,
      aktifSprintMi: ilerleme.aktifSprintMi,
      bugun: veri.bugun,
      kritikEsik,
      ekipler: isaretlilerUstte(ilerleme.satirlar, nedenler).map((e) => ({
        id: e.id,
        ad: e.ad,
        sutunlar: sutunlar.get(e.id) ?? null,
        nedenler: nedenler.get(e.id) ?? [],
      })),
    };
  },
);

/**
 * Seçili sprintte iş verisi olan ekipler ve toplamları (Üretim sütunu,
 * E6-T02, iş sayımı T-53.0). Sprint işleri kartı ve gösterge şeridi kullanır;
 * gecikmiş kart yalnızca Geride ekiplerde sayılır (T-48.1).
 */
export function sprintIsOzeti(ekipler: readonly AnaSayfaEkibi[]) {
  const isliler = ekipler.flatMap((e) =>
    e.sutunlar?.uretim.durum === "var"
      ? [{ id: e.id, ad: e.ad, ...e.sutunlar.uretim }]
      : [],
  );
  return {
    ekipler: isliler,
    tamamlanan: isliler.reduce((t, e) => t + e.isSayisi.tamamlanan, 0),
    toplam: isliler.reduce((t, e) => t + e.isSayisi.toplam, 0),
    gecikmis: isliler.reduce(
      (t, e) =>
        t +
        (e.ekipDurumu?.durum === "geride"
          ? e.ekipDurumu.gecikmisKartlar.length
          : 0),
      0,
    ),
  };
}
