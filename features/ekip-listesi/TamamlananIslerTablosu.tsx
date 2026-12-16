import Link from "next/link";

import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import { ClickUpBaglantisi } from "./ClickUpBaglantisi";
import type { TamamlananIs } from "./tamamlanan";

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

const BAGLANTI =
  "rounded-sm font-medium text-foreground underline decoration-primary underline-offset-4 hover:decoration-2";

/**
 * Tamamlanan işler tablosu (T-54.1, US-54).
 * Her satırda US kimliği, başlık ve son CLOSED tarihi gösterilir; sorumlu kişi
 * saklanmadığı için kişi kolonu yoktur. `detayAdresi` verilirse başlık kart
 * detayına (T-54.2) bağlantı olur; yanındaki "ClickUp'ta aç" kartı ClickUp'ta
 * yeni sekmede açar (T-58.1).
 */
export function TamamlananIslerTablosu({
  isler,
  detayAdresi,
}: {
  isler: readonly TamamlananIs[];
  detayAdresi?: (kartId: string) => string;
}) {
  return (
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Kimlik
            </th>
            <th scope="col" className={BASLIK}>
              Başlık
            </th>
            <th scope="col" className={BASLIK}>
              Kapanış tarihi
            </th>
          </tr>
        </thead>
        <tbody>
          {isler.map((is, i) => (
            <tr
              key={is.id}
              style={{ animationDelay: `${Math.min(i, 20) * 30}ms` }}
              className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
            >
              <td className={`w-px whitespace-nowrap ${ILK_HUCRE}`}>
                <span
                  className={`flex items-center gap-2 font-mono text-body-sm text-muted-foreground ${ILK_HUCRE_ICERIK}`}
                >
                  {is.id}
                </span>
              </td>
              <td>
                {detayAdresi ? (
                  <Link
                    prefetch={false}
                    href={detayAdresi(is.id)}
                    className={BAGLANTI}
                  >
                    {is.baslik}
                  </Link>
                ) : (
                  <span className="font-medium text-foreground">
                    {is.baslik}
                  </span>
                )}
                <ClickUpBaglantisi kartId={is.id} />
              </td>
              <td className="w-px whitespace-nowrap text-muted-foreground tabular-nums">
                {is.kapanisTarihiMetni}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
