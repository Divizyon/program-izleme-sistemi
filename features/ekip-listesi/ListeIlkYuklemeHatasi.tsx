import { SAYI_YOK } from "@/lib/yenileme";

// Başlık hücresi: krem bant, koyu Montserrat, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <thead>
          <tr className="bg-krem">
            {sutunlar.map((s) => (
              <th key={s} scope="col" className={BASLIK}>
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr className="text-muted-foreground [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3">
            {sutunlar.map((s) => (
              <td key={s}>{SAYI_YOK}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
