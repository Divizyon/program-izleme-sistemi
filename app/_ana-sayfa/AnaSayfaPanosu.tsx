import { Suspense, type ReactNode } from "react";

import { PanoIskeleti } from "@/components/PanoKarti";
import { EtkinliklerKarti } from "@/features/etkinlikler/AnaSayfaKartlari";
import { DestekYanitKarti } from "@/features/gunluk-aktiflik/DestekYanitKarti";
import { HaftalikDevamKarti } from "@/features/haftalik-grafik/HaftalikDevamKarti";
import { SprintIsleriKarti } from "@/features/program-ilerlemesi/SprintIsleriKarti";
import { UrunOlgunluguKarti } from "@/features/uretim-urunleri/UrunOlgunluguKarti";

import { EkiplerinDurumuKarti } from "./EkiplerinDurumuKarti";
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
 * Geniş ekranda (xl) üç satır, 12 sütun:
 * 1. Haftalık devam (8) · Dikkat gerektirenler (4, siyah)
 * 2. Sprint özeti (4, siyah) · Sprint işleri (4) · Etkinlikler (4)
 * 3. Ekiplerin durumu (8) · Destek yanıt süresi + Ürün olgunluğu (4)
 * İki siyah kart çapraz durur (sağ üst, sol orta). Dar ekranda alt alta.
 */
export function AnaSayfaPanosu() {
  return (
    <div className="pano-renk flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8 [&>*]:h-full">
          <Yer yukseklik="h-80">
            <HaftalikDevamKarti sira={0} />
          </Yer>
        </div>
        <div className="min-w-0 xl:col-span-4 [&>*]:h-full">
          <Yer yukseklik="h-80" yuzey="siyah">
            <UyarilarKarti sira={1} />
          </Yer>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Yer yukseklik="h-80" yuzey="siyah">
          <SprintOzetiKarti sira={2} />
        </Yer>
        <Yer yukseklik="h-80">
          <SprintIsleriKarti sira={3} />
        </Yer>
        <Yer yukseklik="h-80">
          <EtkinliklerKarti sira={4} />
        </Yer>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="min-w-0 xl:col-span-8">
          <Yer yukseklik="h-80">
            <EkiplerinDurumuKarti sira={5} />
          </Yer>
        </div>
        <div className="flex min-w-0 flex-col gap-5 xl:col-span-4">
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
