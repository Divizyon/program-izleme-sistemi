import Link from "next/link";
import type { ReactNode } from "react";

import { BolunmusMetin } from "./BolunmusMetin";
import { Ikon } from "./Ikon";

const YUZEY = {
  duz: "cerceve-sampanya bg-card text-foreground",
  espresso: "metal-yuzey yuzey-espresso",
  sampanya: "metal-yuzey yuzey-sampanya",
} as const;

/**
 * Ana sayfa (pano) kartı (deneme/ui-ux). Beyaz, kare köşeli, ince şampanya
 * çerçeveli kart; sağ üstte kartın ayrıntılı sayfasına giden ok. `yuzey`:
 * "espresso" espressodan bronza, şampanyaya geçen koyu metal (Sprint özeti);
 * "sampanya" açık şampanya metal, bronz ışıklı (Dikkat gerektirenler).
 * İçindeki renkler globals.css · .yuzey-* ile zemine uyar.
 */
export function PanoKarti({
  baslik,
  adres,
  adresAdi,
  sag,
  yuzey = "duz",
  sira = 0,
  className = "",
  children,
}: {
  baslik: string;
  /** Kartın ayrıntılı sayfası; verilirse sağ üstte ok bağlantısı. */
  adres?: string;
  /** Bağlantının ekran okuyucu adı: "<adresAdi> sayfasına git". */
  adresAdi?: string;
  /** Başlığın sağında, okun solunda (ör. rozet). */
  sag?: ReactNode;
  yuzey?: keyof typeof YUZEY;
  /** Kartlar sırayla belirir (sira × 60 ms). */
  sira?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={baslik}
      style={{ animationDelay: `${sira * 60}ms` }}
      className={`kart relative flex min-w-0 flex-col gap-4 p-5 motion-safe:animate-belir ${YUZEY[yuzey]} ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <h2 className="font-heading text-heading-md text-baslik">
          <BolunmusMetin metin={baslik} gecikmeMs={sira * 60 + 120} />
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          {sag}
          {adres && (
            <Link
              href={adres}
              prefetch={false}
              className="group/git inline-flex size-8 items-center justify-center bg-muted text-foreground transition-[background-color,translate] duration-200 ease-out hover:-translate-y-px hover:bg-muted-hover motion-reduce:transition-none"
            >
              <Ikon
                ad="ok"
                className="size-4 -rotate-45 transition-transform duration-200 ease-out group-hover/git:rotate-0 motion-reduce:transition-none"
              />
              <span className="sr-only">{`${adresAdi ?? baslik} sayfasına git`}</span>
            </Link>
          )}
        </div>
      </header>
      {children}
    </section>
  );
}

/** Kartın verisi gelmediğinde ya da boşken kısa açıklama. */
export function PanoMesaji({
  children,
  hata = false,
}: {
  children: ReactNode;
  hata?: boolean;
}) {
  return (
    <p
      role={hata ? "alert" : "status"}
      className={
        hata
          ? "text-body-md text-foreground nokta-destructive"
          : "text-body-md text-muted-foreground"
      }
    >
      {children}
    </p>
  );
}

/** Kart yüklenirken yerini tutan iskelet (Suspense). */
export function PanoIskeleti({
  yukseklik = "h-48",
  vurgulu = false,
}: {
  yukseklik?: "h-32" | "h-48" | "h-64" | "h-80";
  vurgulu?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`${yukseklik} motion-safe:animate-pulse ${
        vurgulu ? "bg-sampanya" : "cerceve-sampanya bg-card"
      }`}
    />
  );
}
