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
  vurgulu,
}: {
  children: ReactNode;
  yukseklik?: "h-32" | "h-48" | "h-64" | "h-80";
  vurgulu?: boolean;
}) {
  return (
    <Suspense
      fallback={<PanoIskeleti yukseklik={yukseklik} vurgulu={vurgulu} />}
    >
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
 * Geniş ekranda iki sütun: solda haftalık devam, sprint ve ekipler; sağda
 * uyarılar ve kısa sayılar.
 */
export function AnaSayfaPanosu() {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
      <div className="flex min-w-0 flex-col gap-5 xl:col-span-8">
        <Yer yukseklik="h-80">
          <HaftalikDevamKarti sira={0} />
        </Yer>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Yer yukseklik="h-80" vurgulu>
            <SprintOzetiKarti sira={1} />
          </Yer>
          <Yer yukseklik="h-80">
            <SprintIsleriKarti sira={2} />
          </Yer>
        </div>
        <Yer yukseklik="h-80">
          <EkiplerinDurumuKarti sira={3} />
        </Yer>
      </div>

      <div className="flex min-w-0 flex-col gap-5 xl:col-span-4">
        <Yer yukseklik="h-80" vurgulu>
          <UyarilarKarti sira={1} />
        </Yer>
        <Yer yukseklik="h-80">
          <EtkinliklerKarti sira={2} />
        </Yer>
        <Yer yukseklik="h-48">
          <DestekYanitKarti sira={3} />
        </Yer>
        <Yer yukseklik="h-32">
          <UrunOlgunluguKarti sira={4} />
        </Yer>
      </div>
    </div>
  );
}
