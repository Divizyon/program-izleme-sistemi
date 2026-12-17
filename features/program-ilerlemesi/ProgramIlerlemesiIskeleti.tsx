import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import {
  IskeletCubugu,
  IskeletSatirlari,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";
import { KUTU } from "@/components/gorunum";
import { Ikon } from "@/components/Ikon";
import { TABLO_BASLIK } from "@/components/tablo";

import {
  DIKKAT_SUTUNU,
  PROGRAM_ILERLEMESI_BASLIGI,
  SUTUNLAR,
  TABLO,
} from "./ProgramIlerlemesiEkrani";

/** Program İlerlemesi yüklenirken ekranın kendisi; hücreler çubuk. */
export function ProgramIlerlemesiIskeleti() {
  const basliklar = ["Ekip", DIKKAT_SUTUNU, ...SUTUNLAR];
  return (
    <IskeletSayfasi>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <BaslikIpucu {...PROGRAM_ILERLEMESI_BASLIGI} />
      </header>
      <section className={`${KUTU} flex flex-col gap-4`}>
        <AcilirFiltre
          etkinSayisi={0}
          sol={
            <p className="inline-flex items-center gap-2 text-body-md text-muted-foreground">
              Gösterilen:{" "}
              <span className="inline-flex items-center gap-1.5 py-1">
                <Ikon ad="takvim" className="size-3.5 text-muted-foreground" />
                <IskeletCubugu className="h-4 w-40" />
              </span>
            </p>
          }
        >
          {null}
        </AcilirFiltre>
        <div className="-mx-1 overflow-x-auto px-1">
          <table className={TABLO}>
            <thead>
              <tr className="bg-krem">
                {basliklar.map((b) => (
                  <th
                    key={b}
                    scope="col"
                    className={`${TABLO_BASLIK} align-bottom`}
                  >
                    {b}
                  </th>
                ))}
              </tr>
            </thead>
            <IskeletSatirlari sutun={basliklar.length} satir={7} />
          </table>
        </div>
      </section>
    </IskeletSayfasi>
  );
}
