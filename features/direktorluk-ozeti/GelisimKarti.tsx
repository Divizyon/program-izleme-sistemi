import type { GelisimKartiModeli } from "./gelisim-karti";

/**
 * Gelişim kartının içeriği (E8-T03): son yayımlanan 360° döneminin program
 * ortalaması ve dönemin adı. Kişi verisi yok.
 */
export function GelisimKarti({ model }: { model: GelisimKartiModeli }) {
  if (model.durum === "mesaj") {
    return (
      <p data-gelisim="mesaj" className="text-body-md text-muted-foreground">
        {model.mesaj}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <p
        data-gelisim="deger"
        className="font-heading text-heading-lg text-foreground tabular-nums"
      >
        {model.deger}
      </p>
      <p className="text-label text-muted-foreground">{model.etiket}</p>
      <p data-gelisim="donem" className="text-body-sm text-foreground">
        {model.donemAdi}
      </p>
      {model.not ? (
        <p className="text-body-sm text-muted-foreground">{model.not}</p>
      ) : null}
    </div>
  );
}
