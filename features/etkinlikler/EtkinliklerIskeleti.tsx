import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletDugme,
  IskeletFiltreSatiri,
  IskeletSayfaBasligi,
  IskeletSayfasi,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

/** "Etiket … değer" listeli kutu (Plan özeti, Katılım özeti) yerine. */
function ListeKutusu({ satir }: { satir: number }) {
  return (
    <div className={`${ISKELET_KUTU} flex w-full flex-1 flex-col gap-3`}>
      <IskeletBaslik className="w-36" />
      {Array.from({ length: satir }, (_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-4 border-b border-border py-2.5 last:border-b-0"
        >
          <IskeletCubugu className="h-4 w-36" />
          <IskeletCubugu className="h-5 w-10" />
        </div>
      ))}
    </div>
  );
}

/** Etkinlikler yüklenirken düzeni (yazısız): üç kutu, filtre ve haftalık liste. */
export function EtkinliklerIskeleti() {
  return (
    <IskeletSayfasi>
      <IskeletSayfaBasligi />
      <IskeletYenilemeSatiri />
      <div className="grid items-stretch gap-5 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div className={`${ISKELET_KUTU} flex flex-col gap-3`}>
          <IskeletBaslik className="w-72 max-w-full" />
          <IskeletCubugu className="mt-3 h-10 w-full" />
          <IskeletCubugu className="h-10 w-full" />
          <IskeletDugme />
        </div>
        <div className="flex flex-col gap-3">
          <ListeKutusu satir={3} />
          <div className="kart flex flex-col gap-2 border border-border bg-card p-3.5 shadow-card">
            <IskeletCubugu className="h-4 w-44" />
            <IskeletCubugu className="h-8 w-10" />
            <IskeletCubugu className="h-3 w-36" />
          </div>
        </div>
        <ListeKutusu satir={5} />
      </div>
      <IskeletFiltreSatiri sol={false} />
      <div className="flex justify-end">
        <IskeletCubugu className="h-10 w-40" />
      </div>
      <section className={`${ISKELET_KUTU} flex flex-col gap-6`}>
        {[3, 2].map((satir, g) => (
          <div key={g} className="flex flex-col">
            <div className="bg-krem px-3 py-3">
              <IskeletCubugu className="h-4 w-56 bg-card" />
            </div>
            {Array.from({ length: satir }, (_, i) => (
              <div
                key={i}
                className="grid grid-cols-[1fr_10rem_10rem_10rem_9rem] items-center gap-3 border-b border-border px-3 py-3"
              >
                <span className="flex flex-col gap-1.5">
                  <IskeletCubugu className="h-4 w-2/3" />
                  <IskeletCubugu className="h-3 w-1/2" />
                </span>
                <IskeletCubugu className="h-4 w-16" />
                <IskeletCubugu className="h-4 w-28" />
                <IskeletCubugu className="h-4 w-28" />
                <IskeletCubugu className="h-5 w-24 justify-self-end" />
              </div>
            ))}
          </div>
        ))}
      </section>
    </IskeletSayfasi>
  );
}
