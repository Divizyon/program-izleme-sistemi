import {
  ISKELET_KUTU,
  IskeletCubugu,
  IskeletDugme,
  IskeletSayfasi,
  IskeletTablo,
  IskeletYenilemeSatiri,
} from "@/components/EkranIskeleti";

/** Katılımcı listesi yüklenirken düzeni (yazısız): filtre kutusu ve tablo. */
export function KatilimciListesiIskeleti() {
  return (
    <IskeletSayfasi>
      <section className={ISKELET_KUTU}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <IskeletCubugu className="h-10 w-104 max-w-full" />
          <div className="flex gap-2">
            <IskeletDugme />
            <IskeletDugme className="w-72" />
          </div>
        </div>
      </section>
      <section className={`${ISKELET_KUTU} flex flex-col gap-4`}>
        <IskeletYenilemeSatiri />
        <IskeletTablo sutun={8} satir={8} hucreSinifi="px-2.5 py-4" />
      </section>
    </IskeletSayfasi>
  );
}
