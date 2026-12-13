import Link from "next/link";

import { ClickUpBaglantisi } from "./ClickUpBaglantisi";
import type { TamamlananIs } from "./tamamlanan";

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
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          <th scope="col" className="px-3 py-2">
            Kimlik
          </th>
          <th scope="col" className="px-3 py-2">
            Başlık
          </th>
          <th scope="col" className="px-3 py-2">
            Kapanış tarihi
          </th>
        </tr>
      </thead>
      <tbody>
        {isler.map((is) => (
          <tr key={is.id} className="border-b border-border hover:bg-muted">
            <td className="px-3 py-2 font-mono text-body-sm">{is.id}</td>
            <td className="px-3 py-2">
              {detayAdresi ? (
                <Link
                  prefetch={false}
                  href={detayAdresi(is.id)}
                  className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
                >
                  {is.baslik}
                </Link>
              ) : (
                is.baslik
              )}
              <ClickUpBaglantisi kartId={is.id} />
            </td>
            <td className="px-3 py-2 tabular-nums">{is.kapanisTarihiMetni}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
