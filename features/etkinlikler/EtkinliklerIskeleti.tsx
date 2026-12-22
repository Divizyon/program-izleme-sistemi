import { IskeletAlani, IskeletSayfasi } from "@/components/EkranIskeleti";

/**
 * Etkinlikler yüklenirken düzeni (yazısız): solda takvim ve plan, sağda hafta
 * ve öteki kutular.
 */
export function EtkinliklerIskeleti() {
  return (
    <IskeletSayfasi>
      <div />
      <div className="grid items-start gap-4 lg:grid-cols-[23rem_minmax(0,1fr)] 2xl:grid-cols-[24rem_minmax(0,1fr)]">
        {[
          [350, 223],
          [350, 280],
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
