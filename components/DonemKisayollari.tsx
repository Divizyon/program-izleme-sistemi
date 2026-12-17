"use client";

import Link from "next/link";

import {
  donemKisayollari,
  KISAYOLLAR,
  type KisayolGirdisi,
} from "@/lib/donem-kisayollari";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

import { KayanSecim } from "./KayanSecim";
import { useGuncelFiltre } from "./useGuncelFiltre";

const TEMEL =
  "inline-flex h-8 items-center px-3.5 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none";

/**
 * Hazır dönem kısayolları (T-37.1). Her kısayol tarih filtresini değiştiren
 * bir bağlantıdır: tıklanınca adres değişir ve veri sunucuda hemen yeniden
 * okunur (tam sayfa yüklemesi olmadan, next/link, T-0.18), 'Uygula' gerekmez. Ekip, devam filtresi ve sıralama korunur;
 * sıralama tarayıcıda değiştiyse güncel hâli (T-0.16).
 * Seçilemeyen kısayol (aralık program dışında) pasif görünür.
 *
 * Görünüm: muted zeminli tek bir hap içinde bölümlü seçim (segmented);
 * seçili kısayol beyaz, gölgeli bir "tuş" olarak öne çıkar.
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
    <KayanSecim
      aria-label="Dönem kısayolları"
      className="inline-flex flex-wrap gap-1 bg-muted p-1"
    >
      {donemKisayollari(filtre, girdi).map((k) =>
        k.sorgu === null ? (
          <span
            key={k.kod}
            aria-disabled="true"
            className={`${TEMEL} cursor-not-allowed text-muted-foreground opacity-50`}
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
                ? `${TEMEL} bg-secili font-semibold text-secili-yazi shadow-card`
                : `${TEMEL} text-muted-foreground hover:bg-card/60 hover:text-foreground`
            }
          >
            {k.ad}
          </Link>
        ),
      )}
    </KayanSecim>
  );
}

/** Ekran yüklenirken kısayollar: aynı hap ve adlar, tıklanmaz. */
export function DonemKisayollariIskeleti() {
  return (
    <div
      aria-hidden="true"
      className="inline-flex flex-wrap gap-1 bg-muted p-1"
    >
      {KISAYOLLAR.map((k) => (
        <span key={k.kod} className={`${TEMEL} text-muted-foreground`}>
          {k.ad}
        </span>
      ))}
    </div>
  );
}
