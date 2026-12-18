import {
  ISKELET_KUTU,
  IskeletCubugu,
  IskeletDugme,
  IskeletSayfasi,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

/** Katılımcılar ekranı yüklenirken düzeni (yazısız): ağaç ve trend kartı. */
export function KatilimcilarIskeleti() {
  return (
    <IskeletSayfasi>
      <section className={`${ISKELET_KUTU} flex flex-col gap-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <IskeletCubugu className="h-6 w-40" />
          <div className="flex gap-2">
            <IskeletDugme />
            <IskeletDugme />
            <IskeletDugme />
          </div>
        </div>
        <IskeletCubugu className="h-96 w-full" />
      </section>
      <section className={`${ISKELET_KUTU} flex flex-col gap-4`}>
        <IskeletYenilemeSatiri />
        <IskeletCubugu className="h-56 w-full" />
      </section>
    </IskeletSayfasi>
  );
}
