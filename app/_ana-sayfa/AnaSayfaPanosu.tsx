import { Suspense, type ReactNode } from "react";

import { IskeletCubugu } from "@/components/EkranIskeleti";
import { KUTU } from "@/components/gorunum";
import { AnaSayfaTakvimKarti } from "@/features/etkinlikler/AnaSayfaTakvimKarti";

import { EkipKatilimiKarti } from "./EkipKatilimiKarti";
import { ProgramOzeti } from "./ProgramOzeti";

/** Kartın yerini tutan şekil (yazısız, animasyonsuz): kartla aynı çerçeve. */
function Iskelet({ yukseklik, ic }: { yukseklik: string; ic?: ReactNode }) {
  return (
    <div aria-hidden="true" className={`${KUTU} flex flex-col gap-4`}>
      <IskeletCubugu className="h-6 w-56" />
      {ic ?? <IskeletCubugu className={`w-full ${yukseklik}`} />}
    </div>
  );
}

const ISKELETLER = {
  ozet: (
    <Iskelet
      yukseklik=""
      ic={
        <div className="grid gap-2.5 sm:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
          <IskeletCubugu className="h-72" />
          <IskeletCubugu className="h-72" />
        </div>
      }
    />
  ),
  takvim: (
    <div aria-hidden="true" className="flex flex-col gap-5">
      <Iskelet yukseklik="h-80" />
      <Iskelet yukseklik="h-28" />
      <Iskelet yukseklik="h-48" />
    </div>
  ),
  ekipler: <Iskelet yukseklik="h-80" />,
} satisfies Record<string, ReactNode>;

type Yuvalar = Record<keyof typeof ISKELETLER, ReactNode>;

function PanoIzgarasi({ yuva }: { yuva: Yuvalar }) {
  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex min-w-0 flex-col gap-5">
        {yuva.ozet}
        {yuva.ekipler}
      </div>
      <div className="flex min-w-0 flex-col gap-5">{yuva.takvim}</div>
    </div>
  );
}

/**
 * Ana sayfa · Divizyon Dashboard V1 (z8r3fedvdh; tasarım: "Program İzleme
 * navigasyonu" tuvali, 20 Aralık): programın özeti, etkinlik takvimi ve
 * planı, ekiplerin etkinlik katılımı. Yerleşim (PO, 21 Aralık): solda
 * programın özeti ve ekip katılımı, sağda takvim, plan ve yaklaşan
 * etkinlikler. Kartlar sunucuda kendi yetkisini
 * kontrol eder ve kendi Suspense'inde okunur; birbirini beklemez.
 */
export function AnaSayfaPanosu() {
  const yer = (anahtar: keyof Yuvalar, kart: ReactNode) => (
    <Suspense fallback={ISKELETLER[anahtar]}>{kart}</Suspense>
  );
  return (
    <PanoIzgarasi
      yuva={{
        ozet: yer("ozet", <ProgramOzeti />),
        takvim: yer("takvim", <AnaSayfaTakvimKarti />),
        ekipler: yer("ekipler", <EkipKatilimiKarti />),
      }}
    />
  );
}

/** Oturum ve rol okunurken bütün pano: aynı ızgara, kartların iskeletleri. */
export function AnaSayfaPanosuIskeleti() {
  return <PanoIzgarasi yuva={ISKELETLER} />;
}
