import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";
import { sonrakiYon } from "@/lib/devam-siralamasi";

import { Ikon } from "./Ikon";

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
      {/* Başlık düz metin; sıralama yanındaki yuvarlak düğmeyle yapılır. */}
      <span className="inline-flex items-center gap-1.5">
        {children}
        <a
          href={`?${sorgu}`}
          title={
            mevcut === "artan"
              ? "Sıralamayı tersine çevir"
              : "En düşükten en yükseğe sırala"
          }
          className={`inline-flex size-7 items-center justify-center rounded-full transition-[background-color,color,translate] duration-200 ease-out hover:-translate-y-px motion-reduce:transition-none ${
            mevcut
              ? "bg-primary text-primary-foreground hover:bg-primary-hover"
              : "bg-card text-muted-foreground hover:bg-muted-hover hover:text-foreground"
          }`}
        >
          <Ikon
            ad={
              mevcut === "artan"
                ? "yukari"
                : mevcut === "azalan"
                  ? "asagi"
                  : "sirala"
            }
            className="size-3.5"
          />
          <span className="sr-only">
            {mevcut === "artan"
              ? "En düşükten en yükseğe sıralı; tersine çevir"
              : "En düşükten en yükseğe sırala"}
          </span>
        </a>
      </span>
    </th>
  );
}
