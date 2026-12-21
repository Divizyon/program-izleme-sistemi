import { IlerlemeCubugu } from "@/components/IlerlemeCubugu";

import { URETIM_ETIKETI, type UretimKartiModeli } from "./katilim-uretim";

/**
 * Üretim kartının içeriği (E8-T02): aktif sprintte bugüne kadar planlanan
 * işlerin tamamlanma oranı, "%75 (3/4)". Kart adı ya da sorumlu gösterilmez.
 */
export function UretimKarti({ model }: { model: UretimKartiModeli }) {
  if (model.durum === "mesaj") {
    return (
      <p data-uretim="mesaj" className="text-body-md text-muted-foreground">
        {model.mesaj}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p
        data-uretim="deger"
        className="font-heading text-heading-lg text-foreground tabular-nums"
      >
        {model.deger}
      </p>
      <IlerlemeCubugu
        deger={model.tamamlanan}
        toplam={model.planlanan}
        ad={`Üretim: ${model.deger}`}
      />
      <p className="text-label text-muted-foreground">{URETIM_ETIKETI}</p>
    </div>
  );
}
