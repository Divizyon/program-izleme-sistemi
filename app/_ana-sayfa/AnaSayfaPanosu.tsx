import { Suspense, type ReactNode } from "react";

import { PanoIskeleti } from "@/components/PanoKarti";
import { EtkinliklerKarti } from "@/features/etkinlikler/AnaSayfaKartlari";
import { DestekYanitKarti } from "@/features/gunluk-aktiflik/DestekYanitKarti";
import { HaftalikDevamKarti } from "@/features/haftalik-grafik/HaftalikDevamKarti";
import { SprintIsleriKarti } from "@/features/program-ilerlemesi/SprintIsleriKarti";
import { UrunOlgunluguKarti } from "@/features/uretim-urunleri/UrunOlgunluguKarti";

import { EkiplerinDurumuKarti } from "./EkiplerinDurumuKarti";
import { GostergeSeridi } from "./GostergeSeridi";
import { SprintOzetiKarti } from "./SprintOzetiKarti";
import { UyarilarKarti } from "./UyarilarKarti";

/** Kart kendi verisini okurken yerini iskelet tutar; kartlar birbirini beklemez. */
function Yer({
  children,
  yukseklik,
  yuzey,
}: {
  children: ReactNode;
  yukseklik?: "h-32" | "h-48" | "h-64" | "h-80";
  yuzey?: "duz" | "sprint" | "siyah";
}) {
  return (
    <Suspense fallback={<PanoIskeleti yukseklik={yukseklik} yuzey={yuzey} />}>
      {children}
    </Suspense>
  );
}

/**
 * Ana sayfa panosu (deneme/ui-ux). Her kart bir ekranın özetidir; ekranlar
 * ayrıca kendi sayfalarında durur. Kartlar sunucuda kendi yetki kontrolünü
 * yapar; yetkisi olmayan role kart hiç çizilmez. Özellikler birbirini içe
 * aktaramadığı için birden çok ekranı birleştiren kartlar (Sprint özeti,
 * Uyarılar, Ekiplerin durumu) burada, app/_ana-sayfa'da.
 *
 * En üstte gösterge şeridi (dört baş sayı); altında geniş ekranda (xl) iki
 * bağımsız sütun, böylece biri kısa kalınca altında boşluk açılmaz:
 * - Sol (8): Haftalık devam; Sprint özeti (siyah) | Sprint işleri; Ekiplerin
 *   durumu.
 * - Sağ (4): Dikkat gerektirenler (siyah), Etkinlikler, Destek yanıt süresi,
 *   Ürün olgunluğu.
 * Dar ekranda alt alta.
 */
export function AnaSayfaPanosu() {
  return (
    <div className="pano-renk flex flex-col gap-5">
      <Suspense
        fallback={
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <PanoIskeleti yukseklik="h-32" />
            <PanoIskeleti yukseklik="h-32" />
            <PanoIskeleti yukseklik="h-32" />
            <PanoIskeleti yukseklik="h-32" />
          </div>
        }
      >
        <GostergeSeridi />
      </Suspense>

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-5 xl:col-span-8">
          <Yer yukseklik="h-80">
            <HaftalikDevamKarti sira={0} />
          </Yer>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Yer yukseklik="h-80" yuzey="siyah">
              <SprintOzetiKarti sira={2} />
            </Yer>
            <Yer yukseklik="h-80">
              <SprintIsleriKarti sira={3} />
            </Yer>
          </div>
          <Yer yukseklik="h-80">
            <EkiplerinDurumuKarti sira={5} />
          </Yer>
        </div>

        <div className="flex min-w-0 flex-col gap-5 xl:col-span-4">
          <Yer yukseklik="h-80" yuzey="siyah">
            <UyarilarKarti sira={1} />
          </Yer>
          <Yer yukseklik="h-80">
            <EtkinliklerKarti sira={4} />
          </Yer>
          <Yer yukseklik="h-48">
            <DestekYanitKarti sira={6} />
          </Yer>
          <Yer yukseklik="h-32">
            <UrunOlgunluguKarti sira={7} />
          </Yer>
        </div>
      </div>
    </div>
  );
}
