import { Suspense, type ReactNode } from "react";

import { IskeletCubugu } from "@/components/EkranIskeleti";
import { PanoIskeleti, PanoKarti } from "@/components/PanoKarti";
import { EtkinliklerKarti } from "@/features/etkinlikler/AnaSayfaKartlari";
import { EKRANLAR } from "@/lib/yetki";

import { EkiplerinDurumuKarti } from "./EkiplerinDurumuKarti";
import { Gosterge, GostergeSeridi } from "./GostergeSeridi";
import { KritikDestesi } from "./KritikDestesi";
import { SprintOzetiKarti } from "./SprintOzetiKarti";
import { UyarilarKarti } from "./UyarilarKarti";

/**
 * Kart yüklenirken kartın kendisi: aynı kabuk, başlık ve ok; içerik çubuk.
 * Satır sayısı kartın gerçek yüksekliğine yakın tutulur, sayfa zıplamaz.
 */
function KartIskeleti({
  baslik,
  adres,
  satir,
}: {
  baslik: string;
  adres: string;
  satir: number;
}) {
  return (
    <PanoKarti baslik={baslik} adres={adres} className="h-full">
      <div aria-hidden="true" className="flex flex-col gap-3">
        <IskeletCubugu className="h-8 w-24" />
        {Array.from({ length: satir }, (_, i) => (
          <IskeletCubugu
            key={i}
            className={`h-9 ${i % 2 === 0 ? "w-full" : "w-11/12"}`}
          />
        ))}
      </div>
    </PanoKarti>
  );
}

function GostergeIskeleti() {
  return (
    <div className="flex flex-col gap-3">
      {["Haftalık devam", "Destek ilk yanıt"].map((etiket) => (
        <Gosterge key={etiket} etiket={etiket}>
          <IskeletCubugu className="my-1 h-7 w-20" />
          <IskeletCubugu className="h-3 w-28" />
        </Gosterge>
      ))}
    </div>
  );
}

const ISKELETLER = {
  gostergeler: <GostergeIskeleti />,
  etkinlikler: (
    <KartIskeleti
      baslik="Etkinlikler"
      adres={EKRANLAR.etkinlikler.adres}
      satir={3}
    />
  ),
  uyarilar: (
    <KartIskeleti
      baslik="Dikkat gerektirenler"
      adres={EKRANLAR.program_ilerlemesi.adres}
      satir={4}
    />
  ),
  deste: <PanoIskeleti yukseklik="h-64" />,
  ekipler: (
    <KartIskeleti
      baslik="Ekiplerin durumu"
      adres={EKRANLAR.ekip_ozeti.adres}
      satir={7}
    />
  ),
  sprint: (
    <KartIskeleti
      baslik="Sprint özeti"
      adres={EKRANLAR.program_ilerlemesi.adres}
      satir={6}
    />
  ),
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
