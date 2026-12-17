import { Suspense, type ReactNode } from "react";

import { PanoIskeleti } from "@/components/PanoKarti";
import { EtkinliklerKarti } from "@/features/etkinlikler/AnaSayfaKartlari";

import { EkiplerinDurumuKarti } from "./EkiplerinDurumuKarti";
import { GostergeSeridi } from "./GostergeSeridi";
import { KritikDestesi } from "./KritikDestesi";
import { SprintOzetiKarti } from "./SprintOzetiKarti";
import { UyarilarKarti } from "./UyarilarKarti";

/** Kart kendi verisini okurken yerini iskelet tutar; kartlar birbirini beklemez. */
function Yer({
  children,
  yukseklik,
}: {
  children: ReactNode;
  yukseklik?: "h-32" | "h-48" | "h-64" | "h-80";
}) {
  return (
    <Suspense fallback={<PanoIskeleti yukseklik={yukseklik} />}>
      {children}
    </Suspense>
  );
}

/**
 * Ana sayfa panosu (deneme/ui-ux). Her kart bir ekranın özetidir; ekranlar
 * ayrıca kendi sayfalarında durur. Kartlar sunucuda kendi yetki kontrolünü
 * yapar; yetkisi olmayan role kart hiç çizilmez. Özellikler birbirini içe
 * aktaramadığı için birden çok ekranı birleştiren kartlar (Sprint özeti,
 * Dikkat gerektirenler, Ekiplerin durumu) burada, app/_ana-sayfa'da.
 *
 * Bütün kartlar beyaz. Geniş ekranda (xl) iki satır:
 * - Üst hiza: alt alta küçük göstergeler (2), Etkinlikler (3), Dikkat
 *   gerektirenler (4), kritik ekiplerin kart destesi (3, dar).
 * - Alt: Ekiplerin durumu (8, Grafik / Tablo) | Sprint özeti (4).
 * Orta ekranda ikişerli, dar ekranda alt alta.
 */
export function AnaSayfaPanosu() {
  return (
    <div className="pano-renk flex flex-col gap-4">
      {/* Üst hiza (xl'de tek satır): göstergeler, Etkinlikler, Dikkat
          gerektirenler ve dar kritik ekip destesi yan yana; alt kenarları
          aynı hizada (her kutu satırın boyunu doldurur). */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-2">
          <Suspense
            fallback={
              <div aria-hidden="true" className="flex flex-col gap-3">
                <div className="h-20 bg-muted motion-safe:animate-pulse" />
                <div className="h-20 bg-muted motion-safe:animate-pulse" />
              </div>
            }
          >
            <GostergeSeridi />
          </Suspense>
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-3">
          <Yer yukseklik="h-48">
            <EtkinliklerKarti sira={3} />
          </Yer>
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-4">
          <Yer yukseklik="h-64">
            <UyarilarKarti sira={2} />
          </Yer>
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-3">
          <Suspense
            fallback={
              <div
                aria-hidden="true"
                className="h-56 bg-muted motion-safe:animate-pulse"
              />
            }
          >
            <KritikDestesi />
          </Suspense>
        </div>
      </div>

      {/* Alt satır: iki kutunun alt kenarı aynı hizada (kısa olan uzar). */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-8">
          <Yer yukseklik="h-80">
            <EkiplerinDurumuKarti sira={0} />
          </Yer>
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-4">
          <Yer yukseklik="h-64">
            <SprintOzetiKarti sira={1} />
          </Yer>
        </div>
      </div>
    </div>
  );
}
