import "./katilimcilar.css";

import {
  ISKELET_KUTU,
  IskeletCubugu,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";

import { AGAC_KUTUSU_EN_AZ_YUKSEKLIK } from "./agac-yerlesimi";

/**
 * Katılımcılar ekranı yüklenirken düzeni (yazısız). Gerçek ekranla aynı kutu
 * sınıfları, aynı en az yükseklik ve aynı konumlar: yüklenince kutular
 * büyümez, yer değiştirmez (196). Ağaç kutusunda başlık ve üç filtre düğmesi
 * gerçek konumlarında; içinde solda merkez daire, sağında dört squad çubuğu.
 * Trend kartı gerçek kartla aynı iç boşluklu: üstte sekme ve güncelleme
 * satırı, altta grafik ve beş hafta satırı.
 */
export function KatilimcilarIskeleti() {
  return (
    <IskeletSayfasi>
      <section
        data-katilimcilar-ekrani
        className={`${ISKELET_KUTU} relative p-0!`}
        style={{ minHeight: AGAC_KUTUSU_EN_AZ_YUKSEKLIK }}
      >
        <IskeletCubugu className="absolute top-3.5 left-4 h-6 w-40" />
        <div className="absolute top-11.5 left-4 flex gap-2">
          <IskeletCubugu className="h-11 w-28" />
          <IskeletCubugu className="h-11 w-40" />
          <IskeletCubugu className="h-11 w-44" />
        </div>
        <div className="absolute inset-0 flex items-center justify-center gap-16 px-4">
          <span
            aria-hidden="true"
            className="katilimcilar-daire block size-24 shrink-0 bg-muted motion-safe:animate-pulse"
          />
          <div className="flex flex-col gap-14">
            {[0, 1, 2, 3].map((i) => (
              <IskeletCubugu key={i} className="h-19 w-59" />
            ))}
          </div>
        </div>
      </section>
      <section
        data-katilimcilar-ekrani
        className={`${ISKELET_KUTU} px-5.5 pt-4.5 pb-5`}
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <IskeletCubugu className="h-12 w-56" />
            <IskeletCubugu className="h-9 w-80 max-w-full" />
          </div>
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <IskeletCubugu className="h-72 w-full" />
            <div className="flex flex-col gap-2.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <IskeletCubugu key={i} className="h-12 w-full" />
              ))}
            </div>
          </div>
        </div>
      </section>
    </IskeletSayfasi>
  );
}
