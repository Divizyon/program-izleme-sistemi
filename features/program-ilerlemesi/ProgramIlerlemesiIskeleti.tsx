import {
  ISKELET_KUTU,
  IskeletFiltreSatiri,
  IskeletSayfasi,
  IskeletTablo,
} from "@/components/EkranIskeleti";

import { DIKKAT_SUTUNU, SUTUNLAR } from "./ProgramIlerlemesiEkrani";

/** Program İlerlemesi yüklenirken düzeni (yazısız): filtre ve ekip tablosu. */
export function ProgramIlerlemesiIskeleti() {
  return (
    <IskeletSayfasi>
      <section className={`${ISKELET_KUTU} flex flex-col gap-4`}>
        <IskeletFiltreSatiri />
        <IskeletTablo
          sutun={["Ekip", DIKKAT_SUTUNU, ...SUTUNLAR].length}
          satir={7}
        />
      </section>
    </IskeletSayfasi>
  );
}
