import { BaslikIpucu } from "@/components/BaslikIpucu";
import {
  IskeletCubugu,
  IskeletSatirlari,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";
import { KUTU } from "@/components/gorunum";
import { KritikFiltresiIskeleti } from "@/components/KritikFiltresiDugmesi";
import { OrtakYenilemeIskeleti } from "@/components/OrtakYenileme";

import { DurumSayaclari } from "./DurumSayaclari";
import { EsikDugmeleri, ekipOzetiAciklamasi } from "./EkipOzetiEkrani";
import { OzetTablosuBasligi, TABLO } from "./OzetTablosu";

/** Ekip özeti yüklenirken ekranın kendisi; yalnız değerler çubuk. */
export function EkipOzetiIskeleti() {
  return (
    <IskeletSayfasi>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <BaslikIpucu baslik="Ekip özeti" aciklama={ekipOzetiAciklamasi(null)} />
        <EsikDugmeleri
          esik={<IskeletCubugu className="inline-block h-4 w-9" />}
        />
      </header>
      <DurumSayaclari satirlar={null} />
      <section className={`${KUTU} flex flex-col gap-4`}>
        <div className="flex justify-end">
          <KritikFiltresiIskeleti />
        </div>
        <OrtakYenilemeIskeleti>
          <div className="-mx-1 overflow-x-auto px-1">
            <table className={TABLO}>
              <OzetTablosuBasligi />
              <IskeletSatirlari
                sutun={6}
                satir={7}
                satirSinifi="[&>td]:border-b [&>td]:border-border [&>td]:px-4 [&>td]:py-4"
              />
            </table>
          </div>
        </OrtakYenilemeIskeleti>
      </section>
    </IskeletSayfasi>
  );
}
