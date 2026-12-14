import Link from "next/link";

import type { MenuGrubu } from "@/lib/panel-menusu";
import type { Ekran } from "@/lib/yetki";

/**
 * Panel menüsünün görünümü (T-0.7). Hook kullanmaz; aktif öğe dışarıdan
 * verilir. Böylece sunucuda da, testte de aynı çıktıyı verir. Gruplar
 * dikey dizilir; seçili öğe marka %16 zemin ve kalın yazıyla
 * işaretlenir (DESIGN_RULES §8).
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
                      className={`flex items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-body-md ${
                        secili
                          ? "bg-nav-active font-semibold text-foreground"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <span>{oge.ad}</span>
                      {oge.rozet !== undefined && (
                        <span className="text-label font-normal text-muted-foreground tabular-nums">
                          {oge.rozet}
                        </span>
                      )}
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
