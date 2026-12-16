import type { DestekKartiModeli } from "./destek-karti";

/**
 * Destek kartının içeriği (E8-T04): büyük değer ve etiketi. Yalnızca süre
 * metni gelir; talep başlığı, açıklaması, mesajı ve sahibi ekrana girmez.
 */
export function DestekKarti({ model }: { model: DestekKartiModeli }) {
  if (model.durum === "mesaj") {
    return (
      <p data-destek="mesaj" className="text-body-md text-muted-foreground">
        {model.mesaj}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <p
        data-destek="deger"
        className="font-heading text-heading-lg text-foreground"
      >
        {model.deger}
      </p>
      <p className="text-label text-muted-foreground">{model.etiket}</p>
      {model.not ? (
        <p className="text-body-sm text-muted-foreground">{model.not}</p>
      ) : null}
    </div>
  );
}
