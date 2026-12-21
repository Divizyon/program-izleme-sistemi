import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletDugme,
  IskeletFiltreSatiri,
  IskeletSayfasi,
  IskeletTablo,
} from "@/components/EkranIskeleti";

/** 360° sonuçları yüklenirken düzeni (yazısız): araç kartı ve bölümler. */
export function Degerlendirme360Iskeleti() {
  return (
    <IskeletSayfasi>
      <div className={`flex flex-col gap-4 ${ISKELET_KUTU}`}>
        <div className="flex flex-wrap items-center gap-4">
          <IskeletDugme className="h-10 w-24" />
          <IskeletCubugu className="h-4 w-56" />
          <IskeletCubugu className="h-6 w-80 max-w-full" />
        </div>
        <IskeletFiltreSatiri sag={3} />
      </div>
      <section className={`flex flex-col gap-4 ${ISKELET_KUTU}`}>
        <IskeletBaslik className="w-56" />
        <IskeletTablo sutun={5} satir={4} />
      </section>
      <section className={`flex flex-col gap-5 ${ISKELET_KUTU}`}>
        <IskeletBaslik className="w-64" />
        <IskeletTablo sutun={6} satir={5} />
      </section>
    </IskeletSayfasi>
  );
}
