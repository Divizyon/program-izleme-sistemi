import Link from "next/link";

import type { MenuGrubu } from "@/lib/panel-menusu";
import type { Ekran } from "@/lib/yetki";

/**
 * Panel menüsünün görünümü (T-0.7). Hook kullanmaz; aktif öğe dışarıdan
 * verilir. Böylece sunucuda da, testte de aynı çıktıyı verir. Gruplar
 * dikey dizilir; seçili öğe amber zemin ve sol çizgiyle işaretlenir.
 */
export function PanelMenusu({
  gruplar,
  aktif,
}: {
  gruplar: readonly MenuGrubu[];
  aktif: Ekran | null;
}) {
  if (gruplar.length === 0) return null;
  return (
    <nav aria-label="Panel menüsü">
      <ul className="flex flex-col gap-5">
        {gruplar.map((grup) => (
          <li key={grup.baslik} className="flex flex-col gap-1">
            <span className="px-2 text-label tracking-wide text-muted-foreground uppercase">
              {grup.baslik}
            </span>
            <ul className="flex flex-col gap-0.5">
              {grup.ogeler.map((oge) => {
                const secili = oge.ekran === aktif;
                return (
                  <li key={oge.ekran}>
                    <Link
                      href={oge.adres}
                      aria-current={secili ? "page" : undefined}
                      className={`block rounded-sm border-l-2 px-2 py-1.5 text-body-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                        secili
                          ? "border-primary bg-muted font-semibold text-primary"
                          : "border-transparent text-foreground hover:bg-muted"
                      }`}
                    >
                      {oge.ad}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
