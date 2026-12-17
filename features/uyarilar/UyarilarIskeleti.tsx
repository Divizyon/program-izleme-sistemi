import { AcilirFiltre } from "@/components/AcilirFiltre";
import { BaslikIpucu } from "@/components/BaslikIpucu";
import {
  IskeletCubugu,
  IskeletSatirlari,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";
import { KUTU } from "@/components/gorunum";

import {
  BolumBasligi,
  UYARI_TABLOSU,
  UYARILAR_BASLIGI,
  UyariTablosuBasligi,
} from "./UyarilarEkrani";
import { YenileDugmesi } from "./YenileDugmesi";

/**
 * Uyarılar yüklenirken (hesaplama ve okuma sürerken) ekranın kendisi:
 * aynı başlık, Yenile, filtre satırı, iki bölüm ve tablo başlığı; yalnız
 * veriye bağlı değerler çubuk. Parçalar UyarilarEkrani'nden gelir.
 */
export function UyarilarIskeleti() {
  return (
    <IskeletSayfasi>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <BaslikIpucu {...UYARILAR_BASLIGI} />
        <div className="flex flex-col items-end gap-1.5">
          <YenileDugmesi />
          <p className="flex items-center gap-1 text-body-sm text-muted-foreground">
            Son hesaplama: <IskeletCubugu className="h-4 w-28" />
          </p>
        </div>
      </header>

      <AcilirFiltre
        etkinSayisi={0}
        sol={
          <p className="inline-flex items-center gap-2 text-body-md text-muted-foreground">
            Gösterilen: <IskeletCubugu className="h-4 w-28" />
          </p>
        }
      >
        {null}
      </AcilirFiltre>

      <section className={`flex flex-col gap-4 ${KUTU}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BolumBasligi
            baslik="Açık uyarılar"
            sayi={<IskeletCubugu className="inline-block h-4 w-5" />}
          />
          <p className="flex items-center gap-1 text-body-sm text-muted-foreground">
            Karar alınmamış açık uyarı: <IskeletCubugu className="h-4 w-5" />
          </p>
        </div>
        <div className="-mx-1 overflow-x-auto px-1">
          <table className={UYARI_TABLOSU}>
            <UyariTablosuBasligi />
            <IskeletSatirlari sutun={8} satir={3} />
          </table>
        </div>
      </section>

      <section className={`flex flex-col gap-4 ${KUTU}`}>
        <BolumBasligi
          baslik="Geçmiş uyarılar"
          sayi={<IskeletCubugu className="inline-block h-4 w-5" />}
        />
        <div className="-mx-1 overflow-x-auto px-1">
          <table className={UYARI_TABLOSU}>
            <UyariTablosuBasligi gecmis />
            <IskeletSatirlari sutun={9} satir={4} />
          </table>
        </div>
      </section>
    </IskeletSayfasi>
  );
}
