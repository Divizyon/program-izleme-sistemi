import Link from "next/link";
import type { ReactNode } from "react";

import { OrtakYenileme } from "@/components/OrtakYenileme";

import { KART_VERI_YOK, type OzetKartDurumu } from "./kart-durumu";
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
 *
 * Son başarılı güncelleme, "Yenile" / "Tekrar dene", hata satırı ve kısmi
 * uyarısı E4'ün ortak bileşeninden gelir (components/OrtakYenileme; E8-T06 ·
 * AC-4, AC-5). Düğmeler bağlantı katmanının üstündedir (ortak bileşende
 * relative z-10), kart tıklaması onları örtmez. Kart hata verirse önceki veri
 * de gösterilmez (AC-2); boşsa ortak "Veri yok" (AC-3).
 */
export function OzetKarti({
  kod,
  baslik,
  ayrinti,
  durum,
  children,
}: {
  kod: OzetKartKodu;
  baslik: string;
  /** Ayrıntı ekranı: adres (filtre sorgusuyla) ve bağlantının erişilebilir adı. */
  ayrinti?: { adres: string; ad: string };
  /** E8-T06: kartın kaynağına ve kendi okumasına göre durumu. */
  durum: OzetKartDurumu;
  children?: ReactNode;
}) {
  const baslikKimligi = `ozet-kart-${kod}`;
  return (
    <section
      aria-labelledby={baslikKimligi}
      data-ozet-karti={kod}
      data-kart-durumu={durum.tur}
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
      <OrtakYenileme
        hata={durum.tur === "hata"}
        sonGuncelleme={durum.sonGuncelleme}
        kaynak={durum.kaynak ?? undefined}
        oncekiVeriyiTut={false}
        bos={null}
      >
        {durum.tur === "hata" ? null : durum.tur === "bos" ? (
          <p className="text-body-md text-muted-foreground">{KART_VERI_YOK}</p>
        ) : (
          (children ?? (
            <p className="text-body-md text-muted-foreground">
              {KART_ICERIGI_YOK}
            </p>
          ))
        )}
      </OrtakYenileme>
    </section>
  );
}
