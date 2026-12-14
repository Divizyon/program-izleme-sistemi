"use client";

import Link from "next/link";

import { donemKisayollari, type KisayolGirdisi } from "@/lib/donem-kisayollari";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

import { useGuncelFiltre } from "./useGuncelFiltre";

const TEMEL = "rounded-sm border px-3 py-1 text-body-sm";

/**
 * Hazır dönem kısayolları (T-37.1). Her kısayol tarih filtresini değiştiren
 * bir bağlantıdır: tıklanınca adres değişir ve veri sunucuda hemen yeniden
 * okunur (tam sayfa yüklemesi olmadan, next/link, T-0.18), 'Uygula' gerekmez. Ekip, devam filtresi ve sıralama korunur;
 * sıralama tarayıcıda değiştiyse güncel hâli (T-0.16).
 * Seçilemeyen kısayol (aktif sprint yok, aralık program dışında) pasif görünür.
 */
export function DonemKisayollari({
  filtre: sunucuFiltresi,
  girdi,
}: {
  filtre: OrtakFiltre;
  girdi: KisayolGirdisi;
}) {
  const filtre = useGuncelFiltre(sunucuFiltresi);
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
          <Link
            key={k.kod}
            href={k.sorgu === "" ? "?" : `?${k.sorgu}`}
            scroll={false}
            prefetch={false}
            aria-current={k.secili ? "true" : undefined}
            className={
              k.secili
                ? `${TEMEL} border-primary bg-nav-active font-semibold text-foreground`
                : `${TEMEL} border-border bg-card text-foreground hover:bg-muted`
            }
          >
            {k.ad}
          </Link>
        ),
      )}
    </nav>
  );
}
