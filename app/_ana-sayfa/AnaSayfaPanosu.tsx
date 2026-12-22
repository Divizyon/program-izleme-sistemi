import { Suspense, type ReactNode } from "react";

import { IskeletAlani } from "@/components/EkranIskeleti";
import { AnaSayfaTakvimKarti } from "@/features/etkinlikler/AnaSayfaTakvimKarti";

import { EkipKatilimiKarti } from "./EkipKatilimiKarti";
import { ProgramOzeti } from "./ProgramOzeti";

const ISKELETLER = {
  ozet: <IskeletAlani yukseklik={391} />,
  takvim: (
    <div aria-hidden="true" className="flex flex-col gap-5">
      <IskeletAlani yukseklik={530} />
      <IskeletAlani yukseklik={396} />
    </div>
  ),
  ekipler: <IskeletAlani yukseklik={534} />,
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
