import type { TamamlananIs } from "./tamamlanan";

/**
 * Tamamlanan işler tablosu (T-54.1, US-54).
 * Her satırda US kimliği, başlık ve son CLOSED tarihi gösterilir; sorumlu kişi
 * saklanmadığı için kişi kolonu yoktur.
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
            <td className="px-3 py-2">{is.baslik}</td>
            <td className="px-3 py-2 tabular-nums">{is.kapanisTarihiMetni}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
