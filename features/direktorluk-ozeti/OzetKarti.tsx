import Link from "next/link";
import type { ReactNode } from "react";

import { KART_ICERIGI_YOK, type OzetKartKodu } from "./ozet";
import { KUTU } from "@/components/gorunum";

/**
 * Özet kart alanı: başlık ve tek bir içerik yuvası. İçerik verilmezse alan
 * başlığıyla birlikte boş yer tutucu olarak durur. Sonraki işler (E8-T02…T06)
 * yalnızca `children`'ı doldurur; sayfa düzeni burada kalır.
 *
 * Kart tıklanabilir (E8-T10): bağlantı başlıkta durur, `after:` katmanıyla
 * bütün kartı kaplar ("stretched link"). Böylece kartın tamamı tıklanır ama
 * tek bir bağlantı vardır; kart içeriğine sonradan bağlantı ya da düğme
 * konursa `<a>` içinde etkileşimli öğe oluşmaz (kartın tamamını `<a>` yapmak
 * bunu bozardı). Odak halkası başlık bağlantısındadır (DESIGN_RULES §10).
 */
export function OzetKarti({
  kod,
  baslik,
  ayrinti,
  children,
}: {
  kod: OzetKartKodu;
  baslik: string;
  /** Ayrıntı ekranı: adres (filtre sorgusuyla) ve bağlantının erişilebilir adı. */
  ayrinti?: { adres: string; ad: string };
  children?: ReactNode;
}) {
  const baslikKimligi = `ozet-kart-${kod}`;
  return (
    <section
      aria-labelledby={baslikKimligi}
      data-ozet-karti={kod}
      className={`${KUTU} flex min-h-40 flex-col gap-3`}
    >
      <h2
        id={baslikKimligi}
        className="font-heading text-heading-md text-foreground"
      >
        {ayrinti ? (
          <Link
            href={ayrinti.adres}
            aria-label={ayrinti.ad}
            className="after:absolute after:inset-0 after:rounded-md"
          >
            {baslik}
          </Link>
        ) : (
          baslik
        )}
      </h2>
      {children ?? (
        <p className="text-body-md text-muted-foreground">{KART_ICERIGI_YOK}</p>
      )}
    </section>
  );
}
