import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";
import { formatTarihSaat } from "@/lib/tarih";

// Tek şerit başlık: krem bant, uçları yuvarlak.
const BASLIK =
  "border-b-0 px-3 py-2.5 font-heading text-heading-sm whitespace-nowrap text-foreground first:rounded-s-xl last:rounded-e-xl";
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
    <div className="-mx-1 overflow-x-auto px-1">
      <table className="w-full border-separate border-spacing-0 text-left text-body-md">
        <caption className="sr-only">Ürün hedefi değişiklik geçmişi</caption>
        <thead>
          <tr className="bg-krem">
            <th scope="col" className={BASLIK}>
              Zaman
            </th>
            <th scope="col" className={BASLIK}>
              Kim
            </th>
            <th scope="col" className={BASLIK}>
              Eski değer
            </th>
            <th scope="col" className={BASLIK}>
              Yeni değer
            </th>
          </tr>
        </thead>
        <tbody>
          {gecmis.map((d, i) => (
            <tr
              key={d.id}
              style={{ animationDelay: `${120 + i * 45}ms` }}
              className={`${SATIR} motion-safe:animate-belir [&>td]:border-b [&>td]:border-border [&>td]:px-3 [&>td]:py-3`}
            >
              <td className={`whitespace-nowrap tabular-nums ${ILK_HUCRE}`}>
                <span className={`flex ${ILK_HUCRE_ICERIK}`}>
                  {formatTarihSaat(d.zaman)}
                </span>
              </td>
              <td className="text-foreground">{d.kisiAdi}</td>
              <td className="tabular-nums">
                {d.eski === null ? (
                  <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-body-sm text-muted-foreground">
                    İlk giriş
                  </span>
                ) : (
                  <span className="text-muted-foreground">{d.eski}</span>
                )}
              </td>
              <td className="font-heading text-heading-sm text-foreground tabular-nums">
                {d.yeni}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
