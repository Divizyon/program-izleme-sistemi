import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletDugme,
  IskeletFiltreSatiri,
  IskeletSayfasi,
  IskeletTablo,
} from "@/components/EkranIskeleti";

/**
 * Uyarılar yüklenirken ekranın düzeni (yazısız): Yenile ve son hesaplama,
 * filtre satırı, Açık uyarılar (8 sütun) ve Geçmiş uyarılar (9 sütun).
 */
export function UyarilarIskeleti() {
  return (
    <IskeletSayfasi>
      <div className="flex flex-col items-end gap-1.5">
        <IskeletDugme className="w-24" />
        <IskeletCubugu className="h-4 w-48" />
      </div>
      <IskeletFiltreSatiri />
      <section className={`flex flex-col gap-4 ${ISKELET_KUTU}`}>
        <div className="flex items-center justify-between gap-2">
          <IskeletBaslik className="w-40" />
          <IskeletCubugu className="h-4 w-48" />
        </div>
        <IskeletTablo sutun={8} satir={3} />
      </section>
      <section className={`flex flex-col gap-4 ${ISKELET_KUTU}`}>
        <IskeletBaslik className="w-44" />
        <IskeletTablo sutun={9} satir={4} />
      </section>
    </IskeletSayfasi>
  );
}
