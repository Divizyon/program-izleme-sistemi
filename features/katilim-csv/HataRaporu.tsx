import type { CsvSatirHatasi } from "@/lib/csv";

/** Reddedilen satırların raporu: satır no, alan, hata kodu ve açıklama. */
export function HataRaporu({ hatalar }: { hatalar: CsvSatirHatasi[] }) {
  if (hatalar.length === 0) return null;

  return (
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          <th scope="col" className="px-3 py-2">
            Satır
          </th>
          <th scope="col" className="px-3 py-2">
            Alan
          </th>
          <th scope="col" className="px-3 py-2">
            Kod
          </th>
          <th scope="col" className="px-3 py-2">
            Açıklama
          </th>
        </tr>
      </thead>
      <tbody>
        {hatalar.map((h, i) => (
          <tr
            key={`${h.satir}-${h.alan}-${h.kod}-${i}`}
            className="border-b border-border hover:bg-muted"
          >
            <td className="px-3 py-2 tabular-nums">{h.satir}</td>
            <td className="px-3 py-2 font-mono text-body-sm">
              {h.alan || "—"}
            </td>
            <td className="px-3 py-2 font-mono text-body-sm text-destructive">
              {h.kod}
            </td>
            <td className="px-3 py-2">{h.mesaj}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
