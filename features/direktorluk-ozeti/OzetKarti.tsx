import type { ReactNode } from "react";

import { KART_ICERIGI_YOK, type OzetKartKodu } from "./ozet";

/**
 * Özet kart alanı: başlık ve tek bir içerik yuvası. İçerik verilmezse alan
 * başlığıyla birlikte boş yer tutucu olarak durur. Sonraki işler (E8-T02…T06)
 * yalnızca `children`'ı doldurur; sayfa düzeni burada kalır.
 */
export function OzetKarti({
  kod,
  baslik,
  children,
}: {
  kod: OzetKartKodu;
  baslik: string;
  children?: ReactNode;
}) {
  const baslikKimligi = `ozet-kart-${kod}`;
  return (
    <section
      aria-labelledby={baslikKimligi}
      data-ozet-karti={kod}
      className="flex min-h-40 flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-card"
    >
      <h2
        id={baslikKimligi}
        className="font-heading text-heading-md text-foreground"
      >
        {baslik}
      </h2>
      {children ?? (
        <p className="text-body-md text-muted-foreground">{KART_ICERIGI_YOK}</p>
      )}
    </section>
  );
}
