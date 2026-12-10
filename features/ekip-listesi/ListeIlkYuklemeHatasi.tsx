import { SAYI_YOK } from "@/lib/yenileme";

/**
 * Tamamlanan / Bekleyen listelerinde ilk yükleme hatası (önceki veri yok):
 * tablo başlıkları ve değerler "—" (T-52.2, AC-58.4; T-58.1).
 */
export function ListeIlkYuklemeHatasi({
  sutunlar,
}: {
  sutunlar: readonly string[];
}) {
  return (
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          {sutunlar.map((s) => (
            <th key={s} scope="col" className="px-3 py-2">
              {s}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-border text-muted-foreground">
          {sutunlar.map((s) => (
            <td key={s} className="px-3 py-2">
              {SAYI_YOK}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}
