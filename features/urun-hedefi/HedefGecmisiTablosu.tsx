import { formatTarihSaat } from "@/lib/tarih";
import type { HedefDegisikligi } from "@/lib/urun-hedefi";

/**
 * Ürün hedefinin değişiklik geçmişi (E6-T09): kim, ne zaman, eski ve yeni
 * değer; en yeni değişiklik başta. Zaman tr-TR ve Europe/Istanbul.
 */
export function HedefGecmisiTablosu({
  gecmis,
}: {
  gecmis: readonly (HedefDegisikligi & { kisiAdi: string })[];
}) {
  if (gecmis.length === 0) {
    return (
      <p className="text-body-md text-muted-foreground">
        Bu dönem için henüz değişiklik yok.
      </p>
    );
  }
  return (
    <table className="w-full text-left text-body-md">
      <caption className="sr-only">Ürün hedefi değişiklik geçmişi</caption>
      <thead className="text-label text-muted-foreground">
        <tr className="border-b-2 border-border">
          <th scope="col" className="whitespace-nowrap py-2 pr-4">
            Zaman
          </th>
          <th scope="col" className="py-2 pr-4">
            Kim
          </th>
          <th scope="col" className="py-2 pr-4">
            Eski değer
          </th>
          <th scope="col" className="py-2">
            Yeni değer
          </th>
        </tr>
      </thead>
      <tbody>
        {gecmis.map((d) => (
          <tr
            key={d.id}
            className="border-b border-border last:border-0 hover:bg-muted"
          >
            <td className="whitespace-nowrap py-3 pr-4 tabular-nums">
              {formatTarihSaat(d.zaman)}
            </td>
            <td className="py-3 pr-4">{d.kisiAdi}</td>
            <td className="py-3 pr-4 tabular-nums">
              {d.eski === null ? (
                <span className="text-muted-foreground">İlk giriş</span>
              ) : (
                d.eski
              )}
            </td>
            <td className="py-3 tabular-nums">{d.yeni}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
