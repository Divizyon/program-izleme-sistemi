import type { ReactNode } from "react";

import { BOLUM_BASLIGI, KUTU } from "@/components/gorunum";

/**
 * Başlık ve madde madde "etiket … değer" listesi (Plan özeti; deneme/ui-ux,
 * 16 Aralık). Sunucu ve istemci ekranı ile yükleme iskeleti ortak kullanır;
 * iskelette değer çubuktur.
 */
export function OzetKutusu({
  baslik,
  ogeler,
}: {
  baslik: string;
  ogeler: readonly { etiket: string; deger: ReactNode }[];
}) {
  return (
    <div className={`${KUTU} flex w-full flex-1 flex-col gap-3`}>
      <h2 className={BOLUM_BASLIGI}>{baslik}</h2>
      <dl className="flex flex-col">
        {ogeler.map((o) => (
          <div
            key={o.etiket}
            className="flex items-baseline justify-between gap-4 border-b border-border py-2.5 last:border-b-0"
          >
            <dt className="flex items-center gap-2.5 text-body-md text-foreground before:size-1.5 before:shrink-0 before:rounded-full before:bg-baslik-cizgi">
              {o.etiket}
            </dt>
            <dd className="font-heading text-heading-md font-bold text-foreground tabular-nums">
              {o.deger}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
