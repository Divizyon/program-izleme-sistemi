import { donemKisayollari, type KisayolGirdisi } from "@/lib/donem-kisayollari";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

const TEMEL =
  "rounded-sm border px-3 py-1 text-body-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * Hazır dönem kısayolları (T-37.1). Her kısayol tarih filtresini değiştiren
 * bir bağlantıdır: tıklanınca adres değişir ve veri sunucuda hemen yeniden
 * okunur, 'Uygula' gerekmez. Ekip, devam filtresi ve sıralama korunur.
 * Seçilemeyen kısayol (aktif sprint yok, aralık program dışında) pasif görünür.
 */
export function DonemKisayollari({
  filtre,
  girdi,
}: {
  filtre: OrtakFiltre;
  girdi: KisayolGirdisi;
}) {
  return (
    <nav aria-label="Dönem kısayolları" className="flex flex-wrap gap-2">
      {donemKisayollari(filtre, girdi).map((k) =>
        k.sorgu === null ? (
          <span
            key={k.kod}
            aria-disabled="true"
            className={`${TEMEL} border-border text-muted-foreground opacity-50`}
          >
            {k.ad}
          </span>
        ) : (
          <a
            key={k.kod}
            href={k.sorgu === "" ? "?" : `?${k.sorgu}`}
            aria-current={k.secili ? "true" : undefined}
            className={
              k.secili
                ? `${TEMEL} border-primary bg-primary text-primary-foreground`
                : `${TEMEL} border-border bg-card text-foreground hover:bg-muted`
            }
          >
            {k.ad}
          </a>
        ),
      )}
    </nav>
  );
}
