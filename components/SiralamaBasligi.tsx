import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";
import { sonrakiYon } from "@/lib/devam-siralamasi";

/**
 * Sıralanabilir sütun başlığı (T-29.1). Bağlantıdır: tıklanınca adrese
 * ?sirala=<alan>&yon=… yazılır, diğer filtreler korunur (T-35.0).
 */
export function SiralamaBasligi({
  filtre,
  alan,
  children,
  className = "px-3 py-2 text-right",
}: {
  filtre: OrtakFiltre;
  alan: string;
  children: React.ReactNode;
  className?: string;
}) {
  const mevcut = filtre.siralama?.alan === alan ? filtre.siralama.yon : null;
  const sorgu = ortakFiltreSorgusu(
    filtreyiDegistir(filtre, {
      siralama: { alan, yon: sonrakiYon(mevcut) },
    }),
  );
  return (
    <th
      scope="col"
      className={className}
      aria-sort={
        mevcut === "artan"
          ? "ascending"
          : mevcut === "azalan"
            ? "descending"
            : undefined
      }
    >
      <a
        href={`?${sorgu}`}
        className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
      >
        {children}
        <span aria-hidden="true" className="ml-1">
          {mevcut === "artan" ? "↑" : mevcut === "azalan" ? "↓" : "↕"}
        </span>
        <span className="sr-only">
          {mevcut === "artan"
            ? " (en düşükten en yükseğe sıralı; tersine çevir)"
            : " (en düşükten en yükseğe sırala)"}
        </span>
      </a>
    </th>
  );
}
