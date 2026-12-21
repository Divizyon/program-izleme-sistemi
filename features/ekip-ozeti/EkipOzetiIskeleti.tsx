import {
  ISKELET_KUTU,
  IskeletCubugu,
  IskeletDugme,
  IskeletSayfasi,
  IskeletTablo,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

/** Ekip özeti yüklenirken düzeni (yazısız): eşik, dört sayaç ve tablo. */
export function EkipOzetiIskeleti() {
  return (
    <IskeletSayfasi>
      <div className="flex gap-2">
        <IskeletDugme className="w-32" />
        <IskeletDugme className="w-36" />
      </div>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <li
            key={i}
            className="kart flex items-center gap-3 border border-border bg-card p-4 shadow-card"
          >
            <IskeletCubugu className="size-9" />
            <span className="flex flex-col gap-1.5">
              <IskeletCubugu className="h-5 w-24" />
              <IskeletCubugu className="h-4 w-14" />
            </span>
          </li>
        ))}
      </ul>
      <section className={`${ISKELET_KUTU} flex flex-col gap-4`}>
        <div className="flex justify-end">
          <IskeletDugme className="w-72 max-w-full" />
        </div>
        <IskeletYenilemeSatiri />
        <IskeletTablo sutun={6} satir={7} hucreSinifi="px-4 py-4" />
      </section>
    </IskeletSayfasi>
  );
}
