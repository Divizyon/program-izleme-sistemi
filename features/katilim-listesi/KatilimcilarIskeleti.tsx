import "./katilimcilar.css";

import {
  ISKELET_KUTU,
  IskeletCubugu,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";

import { IskeletBoyutuUygula } from "./IskeletBoyutu";
import { ISKELET_BETIGI } from "./iskelet-boyutu";
import {
  AGAC_KUTUSU_EN_AZ_YUKSEKLIK,
  EKIP_GENISLIK,
  EKIP_X,
  EKIP_YUKSEKLIK,
  MERKEZ_DAIRE,
  MERKEZ_HALE,
  MERKEZ_X,
  TABAN_MERKEZ_Y,
  TABAN_YUKSEKLIK,
  TUVAL_GENISLIK,
} from "./agac-yerlesimi";

/** Tuvalin kutudaki üst boşluğu (gerçek ağaçtaki py-2.5). */
const TUVAL_UST = 10;
/** Squad kartları arasındaki dikey adım (4 squad, tasarım). */
const EKIP_ADIM = 130;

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
      {/* Gerçek sayfadaki boş sayfa başlığı (<header>) ile aynı gap'i üretir. */}
      <header />
      <section
        data-katilimcilar-ekrani
        data-iskelet-agac
        suppressHydrationWarning
        className={`${ISKELET_KUTU} relative overflow-hidden p-0!`}
        style={{ minHeight: AGAC_KUTUSU_EN_AZ_YUKSEKLIK }}
      >
        <IskeletCubugu className="absolute top-3.5 left-4 h-6 w-40" />
        <div className="absolute top-11.5 left-4 flex gap-2">
          <IskeletCubugu className="h-11 w-28" />
          <IskeletCubugu className="h-11 w-40" />
          <IskeletCubugu className="h-11 w-44" />
        </div>
        {/* Tuvalle aynı yerleşim: daire solda, squad çubukları onun sağında. */}
        <div
          className="absolute right-0 left-0 mx-auto overflow-visible"
          style={{
            top: TUVAL_UST,
            width: TUVAL_GENISLIK,
            height: TABAN_YUKSEKLIK,
          }}
        >
          <span
            aria-hidden="true"
            className="katilimcilar-daire absolute bg-muted/50 motion-safe:animate-pulse"
            style={{
              left: MERKEZ_X - MERKEZ_HALE,
              top: TABAN_MERKEZ_Y - MERKEZ_HALE,
              width: 2 * MERKEZ_HALE,
              height: 2 * MERKEZ_HALE,
            }}
          />
          <span
            aria-hidden="true"
            className="katilimcilar-daire absolute bg-muted motion-safe:animate-pulse"
            style={{
              left: MERKEZ_X - MERKEZ_DAIRE / 2,
              top: TABAN_MERKEZ_Y - MERKEZ_DAIRE / 2,
              width: MERKEZ_DAIRE,
              height: MERKEZ_DAIRE,
            }}
          />
          {[0, 1, 2, 3].map((i) => (
            <IskeletCubugu
              key={i}
              className="absolute"
              style={{
                left: EKIP_X,
                top:
                  TABAN_MERKEZ_Y + (i - 1.5) * EKIP_ADIM - EKIP_YUKSEKLIK / 2,
                width: EKIP_GENISLIK,
                height: EKIP_YUKSEKLIK,
              }}
            />
          ))}
        </div>
      </section>
      <section
        data-katilimcilar-ekrani
        data-iskelet-trend
        suppressHydrationWarning
        className={`${ISKELET_KUTU} px-5.5 pt-4.5 pb-5`}
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <IskeletCubugu className="h-12 w-56" />
            <IskeletCubugu className="h-9 w-80 max-w-full" />
          </div>
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <IskeletCubugu className="h-77.5 w-full" />
            <div className="flex h-77.5 flex-col justify-between">
              {[0, 1, 2, 3, 4].map((i) => (
                <IskeletCubugu key={i} className="h-14 w-full" />
              ))}
            </div>
          </div>
        </div>
      </section>
      {/* Kayıtlı gerçek boyutu boyamadan önce uygular (ilk yükleme: betik; istemci geçişi: bileşen). */}
      <script dangerouslySetInnerHTML={{ __html: ISKELET_BETIGI }} />
      <IskeletBoyutuUygula />
    </IskeletSayfasi>
  );
}
