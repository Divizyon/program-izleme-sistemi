import Link from "next/link";
import type { ReactNode } from "react";

import { Ikon } from "./Ikon";

/**
 * Ana sayfa (pano) kartı (deneme/ui-ux). Beyaz, yuvarlak köşeli kart; sağ
 * üstte kartın ayrıntılı sayfasına giden yuvarlak ok. `vurgulu` kart marka
 * turuncusunun geçişli zeminiyle öne çıkar (Sprint özeti, Uyarılar).
 */
export function PanoKarti({
  baslik,
  adres,
  adresAdi,
  sag,
  vurgulu = false,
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
  vurgulu?: boolean;
  /** Kartlar sırayla belirir (sira × 60 ms). */
  sira?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={baslik}
      style={{ animationDelay: `${sira * 60}ms` }}
      data-vurgulu={vurgulu || undefined}
      className={`bento-kart relative flex min-w-0 flex-col gap-4 rounded-3xl p-5 shadow-card motion-safe:animate-belir ${
        vurgulu
          ? "bg-linear-to-br from-brand via-brand to-primary-hover text-primary-foreground"
          : "border border-border bg-card text-foreground"
      } ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <h2 className="font-heading text-heading-md">{baslik}</h2>
        <div className="flex shrink-0 items-center gap-2">
          {sag}
          {adres && (
            <Link
              href={adres}
              prefetch={false}
              className={`group/git inline-flex size-8 items-center justify-center rounded-full transition-[background-color,translate] duration-200 ease-out hover:-translate-y-px motion-reduce:transition-none ${
                vurgulu
                  ? "bg-card/80 text-foreground hover:bg-card"
                  : "bg-muted text-foreground hover:bg-muted-hover"
              }`}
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
      className={`${yukseklik} rounded-3xl motion-safe:animate-pulse ${
        vurgulu ? "bg-brand/40" : "border border-border bg-card"
      }`}
    />
  );
}
