import Link from "next/link";

import { EKRANLAR } from "@/lib/yetki";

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
    <nav
      aria-label="Plan ve gerçekleşme sekmeleri"
      className="inline-flex w-fit items-center gap-1 rounded-md border border-border bg-card p-1"
    >
      {SEKMELER.map(({ anahtar, ad, adres }) => {
        const secili = anahtar === aktif;
        return (
          <Link
            key={anahtar}
            href={adres}
            aria-current={secili ? "page" : undefined}
            className={
              secili
                ? "rounded-sm bg-primary px-3 py-1.5 text-body-md font-medium text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                : "rounded-sm px-3 py-1.5 text-body-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            }
          >
            {ad}
          </Link>
        );
      })}
    </nav>
  );
}
