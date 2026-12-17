import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { IskeletCubugu, IskeletSayfasi } from "@/components/EkranIskeleti";
import { KUTU } from "@/components/gorunum";
import { OrtakYenilemeIskeleti } from "@/components/OrtakYenileme";
import { LumaKutusu } from "@/features/luma-aktarimi/LumaKutusu";
import {
  DUSUK_KATILIM_ESIGI,
  OZET_METINLERI as M,
} from "@/lib/etkinlik-katilim-ozeti";

import { ETKINLIKLER_BASLIGI } from "./EtkinliklerEkrani";
import { OzetKutusu } from "./OzetKutusu";

const deger = <IskeletCubugu className="h-5 w-10" />;

/** Etkinlikler yüklenirken ekranın kendisi; sayılar ve satırlar çubuk. */
export function EtkinliklerIskeleti() {
  return (
    <IskeletSayfasi>
      <header className="flex flex-col gap-3">
        <BaslikIpucu {...ETKINLIKLER_BASLIGI} />
        <IskeletCubugu className="h-4 w-72" />
      </header>
      <OrtakYenilemeIskeleti>
        <div className="flex flex-col gap-5">
          <div className="grid items-stretch gap-5 lg:grid-cols-[1.3fr_1fr_1fr]">
            <LumaKutusu>
              <div className="mt-3 flex flex-col gap-3">
                <span className="text-label text-muted-foreground">
                  Etkinlik
                </span>
                <IskeletCubugu className="h-10 w-full" />
                <IskeletCubugu className="h-10 w-full" />
                <IskeletCubugu className="h-10 w-28" />
              </div>
            </LumaKutusu>
            <section className="flex flex-col gap-3">
              <OzetKutusu
                baslik="Plan özeti"
                ogeler={[
                  { etiket: "Planlanan", deger },
                  { etiket: "Gerçekleşen", deger },
                  { etiket: "Plan uyumu", deger },
                ]}
              />
              <div className="kart flex w-full flex-col items-start gap-2 border border-border bg-card p-3.5 shadow-card">
                <span className="font-heading text-heading-sm text-foreground nokta-warning">
                  {M.dusukKatilimli}
                </span>
                <IskeletCubugu className="h-8 w-10" />
                <span className="text-body-sm text-muted-foreground">
                  {M.esik(DUSUK_KATILIM_ESIGI)}
                </span>
              </div>
            </section>
            <OzetKutusu
              baslik="Katılım özeti"
              ogeler={[
                M.toplamKatilan,
                M.sprintKatilan,
                M.sprintDisiKatilan,
                `${M.toplamKayit} (sprint dışı)`,
                M.genelOran,
              ].map((etiket) => ({ etiket, deger }))}
            />
          </div>
          <AcilirFiltre sol={null} etkinSayisi={0}>
            {null}
          </AcilirFiltre>
          <div className="flex justify-end">
            <div className="inline-flex w-fit items-center gap-1 bg-muted p-1">
              <span className="inline-flex h-8 items-center bg-secili px-4 text-body-sm font-semibold text-secili-yazi shadow-card">
                Liste
              </span>
              <span className="inline-flex h-8 items-center px-4 text-body-sm font-medium text-muted-foreground">
                Takvim
              </span>
            </div>
          </div>
          <section className={`${KUTU} flex min-w-0 flex-col gap-6`}>
            {[3, 2].map((satir, g) => (
              <div key={g} className="flex flex-col">
                <div className="flex items-center gap-2 bg-krem px-3 py-2.5 font-heading text-heading-sm text-foreground">
                  Hafta: <IskeletCubugu className="h-4 w-44" />
                </div>
                {Array.from({ length: satir }, (_, i) => (
                  <div
                    key={i}
                    className="grid grid-cols-[1fr_10rem_10rem_10rem_9rem] items-center gap-3 border-b border-border px-3 py-3"
                  >
                    <span className="flex flex-col gap-1.5">
                      <IskeletCubugu className="h-4 w-2/3" />
                      <IskeletCubugu className="h-3 w-1/2" />
                    </span>
                    <IskeletCubugu className="h-4 w-16" />
                    <IskeletCubugu className="h-4 w-28" />
                    <IskeletCubugu className="h-4 w-28" />
                    <IskeletCubugu className="h-5 w-24 justify-self-end" />
                  </div>
                ))}
              </div>
            ))}
          </section>
        </div>
      </OrtakYenilemeIskeleti>
    </IskeletSayfasi>
  );
}
