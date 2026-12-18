import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletFiltreSatiri,
  IskeletSayfasi,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

import { KART_IZGARASI } from "./gorunum";

/** Ürünler yüklenirken düzeni (yazısız): olgunluk dağılımı ve ürün kartları. */
export function UrunlerIskeleti() {
  return (
    <IskeletSayfasi>
      <IskeletYenilemeSatiri />
      <section className={`flex flex-col gap-4 ${ISKELET_KUTU}`}>
        <div className="flex items-center justify-between gap-2">
          <IskeletBaslik className="w-44" />
          <IskeletCubugu className="h-4 w-72" />
        </div>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <li
              key={i}
              className="kart flex flex-col gap-2 border border-border bg-card p-3.5 shadow-card"
            >
              <IskeletCubugu className="h-4 w-20" />
              <IskeletCubugu className="h-8 w-10" />
            </li>
          ))}
        </ul>
      </section>
      <IskeletFiltreSatiri sol={false} />
      <ul className={KART_IZGARASI}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <li
            key={i}
            className="kart flex flex-col border border-border bg-card shadow-card"
          >
            <IskeletCubugu className="h-40 w-full" />
            <div className="flex flex-col gap-2 p-4">
              <IskeletCubugu className="h-5 w-40" />
              <IskeletCubugu className="h-4 w-28" />
            </div>
          </li>
        ))}
      </ul>
    </IskeletSayfasi>
  );
}
