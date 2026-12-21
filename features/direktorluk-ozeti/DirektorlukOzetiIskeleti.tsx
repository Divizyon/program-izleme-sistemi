import {
  ISKELET_KUTU,
  IskeletBaslik,
  IskeletCubugu,
  IskeletSayfasi,
} from "@/components/EkranIskeleti";

import { KART_IZGARASI } from "./DirektorlukOzetiEkrani";
import { OZET_KARTLARI } from "./ozet";

/** Direktörlük özeti yüklenirken düzeni (yazısız): üst bilgi ve kartlar. */
export function DirektorlukOzetiIskeleti() {
  return (
    <IskeletSayfasi>
      <div className="flex flex-col gap-3">
        <IskeletCubugu className="h-8 w-64" />
        <div className="flex flex-wrap gap-8">
          {["w-24", "w-44", "w-32"].map((g) => (
            <span key={g} className="flex flex-col gap-1.5">
              <IskeletCubugu className="h-3 w-16" />
              <IskeletCubugu className={`h-5 ${g}`} />
            </span>
          ))}
        </div>
      </div>
      <div className={KART_IZGARASI}>
        {OZET_KARTLARI.map((k) => (
          <div
            key={k.kod}
            className={`${ISKELET_KUTU} flex min-h-40 flex-col gap-3`}
          >
            <IskeletBaslik className="w-28" />
            <IskeletCubugu className="h-9 w-36" />
            <IskeletCubugu className="h-4 w-52 max-w-full" />
          </div>
        ))}
      </div>
    </IskeletSayfasi>
  );
}
