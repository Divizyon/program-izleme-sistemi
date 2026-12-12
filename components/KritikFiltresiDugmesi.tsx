import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";

import { Ikon } from "./Ikon";

/**
 * "Yalnızca Kritik Durumdakileri Göster" · T-28.1 (US-28). Tek tıklık filtre;
 * açıkken Kritik ve Sınırda satırlar kalır. Durum adreste tutulur
 * (?devam=kritik, T-35.0); diğer filtreler korunur. Bağlantı olduğu için
 * JavaScript gerektirmez.
 */
export function KritikFiltresiDugmesi({ filtre }: { filtre: OrtakFiltre }) {
  const acik = filtre.devamFiltresi;
  const sorgu = ortakFiltreSorgusu(
    filtreyiDegistir(filtre, { devamFiltresi: !acik }),
  );
  return (
    <a
      href={sorgu === "" ? "?" : `?${sorgu}`}
      className={`group/filtre inline-flex h-9 items-center justify-center gap-2 rounded-full ps-3 pe-4 text-body-md font-medium transition-[background-color,translate,box-shadow] duration-200 ease-out hover:-translate-y-px active:translate-y-0 motion-reduce:transition-none ${
        acik
          ? "bg-primary text-primary-foreground shadow-card hover:bg-primary-hover"
          : "border border-border bg-card text-foreground hover:bg-muted hover:shadow-card"
      }`}
    >
      <span
        className={`flex size-5 items-center justify-center rounded-full transition-colors duration-200 ${
          acik
            ? "bg-primary-foreground text-primary"
            : "bg-muted text-muted-foreground group-hover/filtre:bg-card group-hover/filtre:text-foreground"
        }`}
      >
        <Ikon ad={acik ? "tik" : "filtre"} className="size-3" />
      </span>
      Yalnızca Kritik Durumdakileri Göster
      <span className="sr-only">
        {acik ? " (açık, kapatmak için seçin)" : " (kapalı)"}
      </span>
    </a>
  );
}
