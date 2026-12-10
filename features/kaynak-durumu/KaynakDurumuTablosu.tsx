import type { GuncellemeSonucu } from "@/lib/son-guncelleme";
import type { KaynakDurumu } from "@/lib/kaynak-durumu";

const SONUC_SINIFI: Record<GuncellemeSonucu, string> = {
  success:
    "inline-flex items-center rounded-sm bg-success-subtle px-2 py-0.5 text-label text-foreground nokta-success",
  partial:
    "inline-flex items-center rounded-sm bg-warning-subtle px-2 py-0.5 text-label text-foreground nokta-warning",
  failed:
    "inline-flex items-center rounded-sm bg-destructive-subtle px-2 py-0.5 text-label text-foreground nokta-destructive",
};

/**
 * Dört kaynağın son güncellemesi ve sonucu (T-12.3). Her kaynak ayrı satırda;
 * ekranda "Şimdi aktar" düğmesi ve 24 saat uyarısı yok.
 */
export function KaynakDurumuTablosu({
  durumlar,
}: {
  durumlar: readonly KaynakDurumu[];
}) {
  return (
    <table className="w-full text-left text-body-md">
      <thead className="text-label text-muted-foreground">
        <tr className="border-b border-border">
          <th scope="col" className="py-2 pr-4">
            Kaynak
          </th>
          <th scope="col" className="py-2 pr-4">
            Son güncelleme
          </th>
          <th scope="col" className="py-2">
            Sonuç
          </th>
        </tr>
      </thead>
      <tbody>
        {durumlar.map((d) => (
          <tr key={d.kaynak} className="border-b border-border last:border-0">
            <th scope="row" className="py-3 pr-4 font-medium">
              {d.ad}
            </th>
            {d.durum === "var" ? (
              <>
                <td className="py-3 pr-4 tabular-nums">{d.zamanMetni}</td>
                <td className="whitespace-nowrap py-3">
                  {d.sonuc && d.sonucMetni ? (
                    <span className={SONUC_SINIFI[d.sonuc]}>
                      {d.sonucMetni}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      Sonuç yazılmadı
                    </span>
                  )}
                </td>
              </>
            ) : (
              <td
                colSpan={2}
                className={
                  d.durum === "okunamadi"
                    ? "py-3 text-foreground nokta-destructive"
                    : "py-3 text-muted-foreground"
                }
              >
                {d.metin}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
