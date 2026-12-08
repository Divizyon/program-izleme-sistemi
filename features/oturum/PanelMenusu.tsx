import Link from "next/link";

import type { MenuGrubu } from "@/lib/panel-menusu";
import type { Ekran } from "@/lib/yetki";

/**
 * Panel menüsünün görünümü (T-0.7). Hook kullanmaz; aktif öğe dışarıdan
 * verilir. Böylece sunucuda da, testte de aynı çıktıyı verir.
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
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        {gruplar.map((grup) => (
          <li key={grup.baslik} className="flex flex-col gap-1">
            <span className="text-label text-muted-foreground">
              {grup.baslik}
            </span>
            <ul className="flex flex-wrap gap-1">
              {grup.ogeler.map((oge) => {
                const secili = oge.ekran === aktif;
                return (
                  <li key={oge.ekran}>
                    <Link
                      href={oge.adres}
                      aria-current={secili ? "page" : undefined}
                      className={`rounded-sm px-3 py-1 text-body-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                        secili
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-muted"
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
