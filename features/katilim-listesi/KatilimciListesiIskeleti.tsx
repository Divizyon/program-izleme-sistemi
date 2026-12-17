import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import { DonemKisayollariIskeleti } from "@/components/DonemKisayollari";
import { IskeletSatirlari, IskeletSayfasi } from "@/components/EkranIskeleti";
import { KUTU } from "@/components/gorunum";
import { KritikFiltresiIskeleti } from "@/components/KritikFiltresiDugmesi";
import { OrtakYenilemeIskeleti } from "@/components/OrtakYenileme";

import {
  KATILIMCI_LISTESI_BASLIGI,
  KATILIMCI_TABLOSU,
  KatilimciTablosuBasligi,
} from "./KatilimciListesiEkrani";

/** Katılımcı devam listesi yüklenirken ekranın kendisi; değerler çubuk. */
export function KatilimciListesiIskeleti() {
  return (
    <IskeletSayfasi>
      <header>
        <BaslikIpucu {...KATILIMCI_LISTESI_BASLIGI} />
      </header>
      <section aria-label="Filtreler" className={KUTU}>
        <AcilirFiltre
          sol={<DonemKisayollariIskeleti />}
          sag={<KritikFiltresiIskeleti />}
          etkinSayisi={0}
        >
          {null}
        </AcilirFiltre>
      </section>
      <section className={`${KUTU} flex flex-col gap-4`}>
        <OrtakYenilemeIskeleti>
          <div className="-mx-1 px-1">
            <table className={KATILIMCI_TABLOSU}>
              <KatilimciTablosuBasligi />
              <IskeletSatirlari
                sutun={8}
                satir={8}
                satirSinifi="[&>td]:border-b [&>td]:border-border [&>td]:px-2.5 [&>td]:py-4"
              />
            </table>
          </div>
        </OrtakYenilemeIskeleti>
      </section>
    </IskeletSayfasi>
  );
}
