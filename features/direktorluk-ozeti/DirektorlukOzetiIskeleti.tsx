import { IskeletCubugu, IskeletSayfasi } from "@/components/EkranIskeleti";

import { KART_IZGARASI, OzetUstBilgisi } from "./DirektorlukOzetiEkrani";
import { OZET_KARTLARI } from "./ozet";
import { OzetKarti } from "./OzetKarti";

const cubuk = (genislik: string) => (
  <IskeletCubugu className={`mt-1 h-5 ${genislik}`} />
);

/** Direktörlük özeti yüklenirken ekranın kendisi: aynı kartlar, değerler çubuk. */
export function DirektorlukOzetiIskeleti() {
  return (
    <IskeletSayfasi>
      <OzetUstBilgisi
        donem={cubuk("w-24")}
        aralik={cubuk("w-44")}
        enEskiVeri={cubuk("w-32")}
      />
      <div className={KART_IZGARASI}>
        {OZET_KARTLARI.map((k) => (
          <OzetKarti key={k.kod} kod={k.kod} baslik={k.baslik}>
            <div className="flex flex-col gap-2">
              <IskeletCubugu className="h-9 w-36" />
              <IskeletCubugu className="h-4 w-52 max-w-full" />
            </div>
          </OzetKarti>
        ))}
      </div>
    </IskeletSayfasi>
  );
}
