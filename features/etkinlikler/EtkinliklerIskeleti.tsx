import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletDugme,
  IskeletSayfaBasligi,
  IskeletSayfasi,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

/** Sağ sütun kutusu: başlık ve bir görsel alan. */
function SagKutu({ yukseklik }: { yukseklik: string }) {
  return (
    <div className={`${ISKELET_KUTU} flex flex-col gap-4`}>
      <IskeletBaslik className="w-44" />
      <IskeletCubugu className={`${yukseklik} w-full`} />
    </div>
  );
}

/** Etkinlikler V1 yüklenirken düzeni (yazısız): takvim + hafta, sağda üç kutu. */
export function EtkinliklerIskeleti() {
  return (
    <IskeletSayfasi>
      <IskeletSayfaBasligi />
      <IskeletYenilemeSatiri />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-4">
          <section className={`${ISKELET_KUTU} flex flex-col gap-3`}>
            <div className="flex items-center gap-3">
              <IskeletBaslik className="w-44" />
              <IskeletCubugu className="size-10" />
              <IskeletCubugu className="size-10" />
              <IskeletDugme className="w-20" />
              <span className="flex-1" />
              <IskeletCubugu className="h-10 w-44" />
              <IskeletDugme />
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 35 }, (_, i) => (
                <IskeletCubugu key={i} className="h-24 w-full" />
              ))}
            </div>
          </section>
          <SagKutu yukseklik="h-36" />
        </div>
        <div className="flex flex-col gap-4">
          <SagKutu yukseklik="h-36" />
          <SagKutu yukseklik="h-44" />
          <SagKutu yukseklik="h-40" />
        </div>
      </div>
    </IskeletSayfasi>
  );
}
