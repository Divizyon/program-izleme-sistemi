import { Suspense, type ReactNode } from "react";

import { IskeletCubugu } from "@/components/EkranIskeleti";
import { PanoIskeleti } from "@/components/PanoKarti";
import { EtkinliklerKarti } from "@/features/etkinlikler/AnaSayfaKartlari";

import { EkiplerinDurumuKarti } from "./EkiplerinDurumuKarti";
import { GostergeSeridi } from "./GostergeSeridi";
import { KritikDestesi } from "./KritikDestesi";
import { SprintOzetiKarti } from "./SprintOzetiKarti";
import { UyarilarKarti } from "./UyarilarKarti";

/**
 * Kart yüklenirken yerini tutan şekil (yazısız, giriş animasyonsuz): kartla
 * aynı çerçeve, başlık ve ok yerine çubuk. Kart gelince kendi animasyonuyla
 * bir kez görünür; dış ve iç iskelet aynı olduğu için geçiş fark edilmez.
 */
function KartIskeleti({ satir }: { satir: number }) {
  return (
    <div
      aria-hidden="true"
      className="kart cerceve-pano flex h-full min-w-0 flex-col gap-3 bg-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <IskeletCubugu className="h-6 w-36" />
        <IskeletCubugu className="size-8" />
      </div>
      <IskeletCubugu className="h-8 w-24" />
      {Array.from({ length: satir }, (_, i) => (
        <IskeletCubugu
          key={i}
          className={`h-9 ${i % 2 === 0 ? "w-full" : "w-11/12"}`}
        />
      ))}
    </div>
  );
}

function GostergeIskeleti() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="cerceve-pano flex w-full flex-col gap-1.5 bg-card px-3.5 py-2.5"
        >
          <IskeletCubugu className="h-3 w-24" />
          <IskeletCubugu className="h-7 w-20" />
          <IskeletCubugu className="h-3 w-28" />
        </div>
      ))}
    </div>
  );
}

const ISKELETLER = {
  gostergeler: <GostergeIskeleti />,
  etkinlikler: <KartIskeleti satir={3} />,
  uyarilar: <KartIskeleti satir={4} />,
  deste: <PanoIskeleti yukseklik="h-64" />,
  ekipler: <KartIskeleti satir={7} />,
  sprint: <KartIskeleti satir={6} />,
} satisfies Record<string, ReactNode>;

type Yuvalar = Record<keyof typeof ISKELETLER, ReactNode>;

/**
 * Panonun ızgarası (deneme/ui-ux): gerçek pano ve yükleme iskeleti aynı
 * yerleşimi kullanır. Geniş ekranda (xl) iki satır:
 * - Üst hiza: alt alta küçük göstergeler (2), Etkinlikler (3), Dikkat
 *   gerektirenler (4), kritik ekiplerin kart destesi (3, dar).
 * - Alt: Ekiplerin durumu (8, Grafik / Tablo) | Sprint özeti (4).
 * Orta ekranda ikişerli, dar ekranda alt alta.
 */
function PanoIzgarasi({ yuva }: { yuva: Yuvalar }) {
  return (
    <div className="pano-renk flex flex-col gap-4">
      {/* Üst hiza: alt kenarları aynı hizada (her kutu satırın boyunu doldurur). */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-2">
          {yuva.gostergeler}
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-3">
          {yuva.etkinlikler}
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-4">
          {yuva.uyarilar}
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-3">
          {yuva.deste}
        </div>
      </div>
      {/* Alt satır: iki kutunun alt kenarı aynı hizada (kısa olan uzar). */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-8">
          {yuva.ekipler}
        </div>
        <div className="flex min-w-0 flex-col *:flex-1 xl:col-span-4">
          {yuva.sprint}
        </div>
      </div>
    </div>
  );
}

/**
 * Ana sayfa panosu (deneme/ui-ux). Her kart bir ekranın özetidir; ekranlar
 * ayrıca kendi sayfalarında durur. Kartlar sunucuda kendi yetki kontrolünü
 * yapar; yetkisi olmayan role kart hiç çizilmez. Özellikler birbirini içe
 * aktaramadığı için birden çok ekranı birleştiren kartlar (Sprint özeti,
 * Dikkat gerektirenler, Ekiplerin durumu) burada, app/_ana-sayfa'da.
 * Her kart kendi verisini okurken yerini kendi iskeleti tutar; kartlar
 * birbirini beklemez.
 */
export function AnaSayfaPanosu() {
  const yer = (anahtar: keyof Yuvalar, kart: ReactNode) => (
    <Suspense fallback={ISKELETLER[anahtar]}>{kart}</Suspense>
  );
  return (
    <PanoIzgarasi
      yuva={{
        gostergeler: yer("gostergeler", <GostergeSeridi />),
        etkinlikler: yer("etkinlikler", <EtkinliklerKarti sira={3} />),
        uyarilar: yer("uyarilar", <UyarilarKarti sira={2} />),
        deste: yer("deste", <KritikDestesi />),
        ekipler: yer("ekipler", <EkiplerinDurumuKarti sira={0} />),
        sprint: yer("sprint", <SprintOzetiKarti sira={1} />),
      }}
    />
  );
}

/** Oturum ve rol okunurken bütün pano: aynı ızgara, kartların iskeletleri. */
export function AnaSayfaPanosuIskeleti() {
  return <PanoIzgarasi yuva={ISKELETLER} />;
}
