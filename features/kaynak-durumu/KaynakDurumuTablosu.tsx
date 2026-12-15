import type { GuncellemeSonucu } from "@/lib/son-guncelleme";
import type { KaynakDurumu } from "@/lib/kaynak-durumu";

import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

const ROZET =
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-body-sm text-foreground";

const SONUC_SINIFI: Record<GuncellemeSonucu, string> = {
  success: `${ROZET} bg-success-subtle nokta-success`,
  partial: `${ROZET} bg-warning-subtle nokta-warning`,
  failed: `${ROZET} bg-destructive-subtle nokta-destructive`,
};

// Başlık hücresi: krem bant, Montserrat; uçları yuvarlak (Ekip özeti tablosu).
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";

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
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Kaynak
            </th>
            <th scope="col" className={BASLIK}>
              Son güncelleme
            </th>
            <th scope="col" className={BASLIK}>
              Sonuç
            </th>
          </tr>
        </thead>
        <tbody>
          {durumlar.map((d, i) => (
            <tr
              key={d.kaynak}
              style={{ animationDelay: `${120 + i * 45}ms` }}
              className={`${SATIR} motion-safe:animate-belir [&>*]:border-b [&>*]:border-border [&>*]:px-3 [&>*]:py-3`}
            >
              <th scope="row" className={`font-medium ${ILK_HUCRE}`}>
                <span className={`flex items-center gap-2 ${ILK_HUCRE_ICERIK}`}>
                  {d.ad}
                </span>
              </th>
              {d.durum === "var" ? (
                <>
                  <td className="tabular-nums">{d.zamanMetni}</td>
                  <td className="whitespace-nowrap">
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
                      ? "text-foreground nokta-destructive"
                      : "text-muted-foreground"
                  }
                >
                  {d.metin}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
