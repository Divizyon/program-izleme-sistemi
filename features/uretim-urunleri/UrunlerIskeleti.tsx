import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import {
  IskeletCubugu,
  IskeletSatirlari,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";
import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";
import { OrtakYenilemeIskeleti } from "@/components/OrtakYenileme";

import { BASLIK, BASLIKLAR, SEVIYE_KARTI, URUN_TABLOSU } from "./gorunum";
import { URUNLER_BASLIGI } from "./UretimUrunleriEkrani";
import { OLGUNLUK_SEVIYELERI } from "./urunler";

/** Ürünler yüklenirken ekranın kendisi; sayılar ve satırlar çubuk. */
export function UrunlerIskeleti() {
  return (
    <IskeletSayfasi>
      <header>
        <BaslikIpucu {...URUNLER_BASLIGI} />
      </header>
      <OrtakYenilemeIskeleti>
        <div className="flex flex-col gap-5">
          <section className={`flex flex-col gap-4 ${KUTU}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={BOLUM_BASLIGI}>Olgunluk dağılımı</h2>
              <p className="flex items-center gap-1 py-1 text-body-sm text-muted-foreground">
                Sayılan ürün: <IskeletCubugu className="h-4 w-6" /> · Geçmiş
                dönem ürünleri sayılmaz.
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {OLGUNLUK_SEVIYELERI.map((s) => (
                <li key={s.kod}>
                  <div className={`${SEVIYE_KARTI} border-border bg-card`}>
                    <span className="font-heading text-heading-sm text-muted-foreground">
                      {s.ad}
                    </span>
                    <IskeletCubugu className="h-8 w-10" />
                  </div>
                </li>
              ))}
            </ul>
          </section>
          <AcilirFiltre sol={null} etkinSayisi={0}>
            {null}
          </AcilirFiltre>
          <section className={`flex flex-col gap-3 ${KUTU}`}>
            <div className="-mx-1 overflow-x-auto px-1">
              <table className={URUN_TABLOSU}>
                <thead>
                  <tr className="bg-krem">
                    {BASLIKLAR.map((b) => (
                      <th key={b} scope="col" className={BASLIK}>
                        {b}
                      </th>
                    ))}
                  </tr>
                </thead>
                <IskeletSatirlari sutun={BASLIKLAR.length} satir={7} />
              </table>
            </div>
          </section>
        </div>
      </OrtakYenilemeIskeleti>
    </IskeletSayfasi>
  );
}
