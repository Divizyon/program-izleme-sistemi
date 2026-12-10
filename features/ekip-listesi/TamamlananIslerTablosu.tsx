import { clickupAdresi } from "./gecikmis";
import type { TamamlananIs } from "./tamamlanan";

/**
 * Tamamlanan işler tablosu (T-54.1, US-54).
 * Her satırda US kimliği, başlık ve son CLOSED tarihi gösterilir; sorumlu kişi
 * saklanmadığı için kişi kolonu yoktur. Başlık kartı ClickUp'ta yeni sekmede
 * açar (T-58.1).
 */
export function TamamlananIslerTablosu({
  isler,
}: {
  isler: readonly TamamlananIs[];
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
              <a
                href={clickupAdresi(is.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline decoration-primary underline-offset-2 hover:decoration-2"
              >
                {is.baslik}
              </a>
            </td>
            <td className="px-3 py-2 tabular-nums">{is.kapanisTarihiMetni}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
