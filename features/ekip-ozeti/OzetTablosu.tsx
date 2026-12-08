import type { EkipOzetiSatiri } from "./ozet";

export const BOS_MESAJI = "Henüz devam verisi yok.";

/**
 * Ekip özet tablosu (T-20.1). Yalnızca ekip adı, aktif üye sayısı ve ekip
 * ortalaması çizilir; kişi adı, kişi bazlı sayı ya da katılımcı bağlantısı yok.
 */
export function OzetTablosu({
  satirlar,
}: {
  satirlar: readonly EkipOzetiSatiri[];
}) {
  if (satirlar.length === 0) {
    return <p className="text-body-md text-muted-foreground">{BOS_MESAJI}</p>;
  }

  return (
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          <th scope="col" className="px-3 py-2">
            Ekip
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            Aktif Üye
          </th>
          <th scope="col" className="px-3 py-2 text-right">
            Ortalama Devam
          </th>
        </tr>
      </thead>
      <tbody>
        {satirlar.map((s) => (
          <tr key={s.ekipId} className="border-b border-border hover:bg-muted">
            <td className="px-3 py-2">{s.ad}</td>
            <td className="px-3 py-2 text-right tabular-nums">
              {s.aktifUyeSayisi}
            </td>
            <td className="px-3 py-2 text-right tabular-nums">{s.oranMetni}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
