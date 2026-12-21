import { IlerlemeCubugu } from "@/components/IlerlemeCubugu";

import {
  URUN_HEDEFI_ETIKETI,
  type UrunHedefiKartiModeli,
} from "./urun-hedefi-karti";

/**
 * Ürün hedefi kartının içeriği (E8-T05): program döneminde gerçekleşen ürün
 * ve hedef, "8 / 20 ürün"; hedef yoksa "Hedef girilmedi".
 */
export function UrunHedefiKarti({ model }: { model: UrunHedefiKartiModeli }) {
  if (model.durum === "mesaj") {
    return (
      <p
        data-urun-hedefi="mesaj"
        className="text-body-md text-muted-foreground"
      >
        {model.mesaj}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <p
        data-urun-hedefi="deger"
        className="font-heading text-heading-lg text-foreground tabular-nums"
      >
        {model.deger}
      </p>
      <IlerlemeCubugu
        deger={model.gerceklesen}
        toplam={model.hedef}
        ad={`Ürün hedefi: ${model.deger}`}
      />
      <p className="text-label text-muted-foreground">{URUN_HEDEFI_ETIKETI}</p>
    </div>
  );
}
