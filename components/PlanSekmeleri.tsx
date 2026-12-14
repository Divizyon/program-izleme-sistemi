import Link from "next/link";

import { EKRANLAR } from "@/lib/yetki";

import { KayanSecim } from "./KayanSecim";

// Plan ve gerçekleşme ekranının alt sekmeleri (T-44.1). İki ekran da bu
// bileşeni kullanır; özellikler birbirini içe aktarmadığı için burada durur.

export type PlanSekmesi = "ozet" | "ilk_guncel";

const SEKMELER: { anahtar: PlanSekmesi; ad: string; adres: string }[] = [
  { anahtar: "ozet", ad: "Özet", adres: EKRANLAR.plan_ozeti.adres },
  {
    anahtar: "ilk_guncel",
    ad: "İlk ve güncel plan",
    adres: EKRANLAR.ilk_guncel_plan.adres,
  },
];

export function PlanSekmeleri({ aktif }: { aktif: PlanSekmesi }) {
  return (
    <KayanSecim
      aria-label="Plan ve gerçekleşme sekmeleri"
      className="inline-flex w-fit items-center gap-1 rounded-full bg-muted p-1 motion-safe:animate-belir"
    >
      {SEKMELER.map(({ anahtar, ad, adres }) => {
        const secili = anahtar === aktif;
        return (
          <Link
            key={anahtar}
            href={adres}
            aria-current={secili ? "page" : undefined}
            className={`inline-flex h-8 items-center rounded-full px-4 text-body-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200 ease-out motion-reduce:transition-none ${
              secili
                ? "bg-card font-semibold text-foreground shadow-card"
                : "text-muted-foreground hover:bg-card/60 hover:text-foreground"
            }`}
          >
            {ad}
          </Link>
        );
      })}
    </KayanSecim>
  );
}
