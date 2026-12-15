import Link from "next/link";
import type { ReactNode } from "react";

import { BolunmusMetin } from "./BolunmusMetin";
import { Ikon } from "./Ikon";

const YUZEY = {
  duz: "cerceve-pano bg-card text-foreground",
  sprint: "metal-yuzey yuzey-sprint",
  siyah: "metal-yuzey metalik-siyah yuzey-siyah",
} as const;

/**
 * Ana sayfa (pano) kartı (deneme/ui-ux). Beyaz, kare köşeli, ince
 * çerçeveli kart; sağ üstte kartın ayrıntılı sayfasına giden ok. `yuzey`:
 * "sprint" metalik Divizyon sarısı, siyah yazılı (Sprint özeti); "siyah"
 * metalik siyah, sarı vurgulu (Dikkat gerektirenler).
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
              className="group/git pano-ok inline-flex size-8 items-center justify-center transition-[background-color,translate] duration-200 ease-out hover:-translate-y-px motion-reduce:transition-none"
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

const ISKELET_ZEMINI = {
  duz: "cerceve-pano bg-card",
  sprint: "bg-brand",
  siyah: "metalik-siyah",
} as const;

/** Kart yüklenirken yerini tutan iskelet (Suspense). */
export function PanoIskeleti({
  yukseklik = "h-48",
  yuzey = "duz",
}: {
  yukseklik?: "h-32" | "h-48" | "h-64" | "h-80";
  yuzey?: keyof typeof ISKELET_ZEMINI;
}) {
  return (
    <div
      aria-hidden="true"
      className={`${yukseklik} motion-safe:animate-pulse ${ISKELET_ZEMINI[yuzey]}`}
    />
  );
}
