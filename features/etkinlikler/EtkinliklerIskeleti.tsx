import { IskeletAlani, IskeletSayfasi } from "@/components/EkranIskeleti";

/** Etkinlikler yüklenirken düzeni (yazısız): takvim + hafta, sağda üç kutu. */
export function EtkinliklerIskeleti() {
  return (
    <IskeletSayfasi>
      <div />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]">
        {[
          [650, 189],
          [223, 280, 280],
        ].map((sutun, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-4">
            {sutun.map((y, j) => (
              <IskeletAlani key={j} yukseklik={y} />
            ))}
          </div>
        ))}
      </div>
    </IskeletSayfasi>
  );
}
