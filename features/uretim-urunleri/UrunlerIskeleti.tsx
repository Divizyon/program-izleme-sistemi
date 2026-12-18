import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletFiltreSatiri,
  IskeletSayfasi,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

/** Ürünler yüklenirken düzeni (yazısız): olgunluk dağılımı ve ürün vitrini. */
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
      <IskeletCubugu className="h-36 w-full" />
      <IskeletCubugu className="h-112 w-full" />
    </IskeletSayfasi>
  );
}
