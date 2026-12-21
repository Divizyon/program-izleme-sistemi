import { KATILIM_ETIKETLERI, type KatilimKartiModeli } from "./katilim-uretim";

/**
 * Katılım kartının içeriği (E8-T02): program geneli devam oranı ve aktif ekip
 * sayısı. Yalnızca iki sayı gelir; kişi adı ya da kişi bazlı sayı yoktur.
 */
export function KatilimKarti({ model }: { model: KatilimKartiModeli }) {
  if (model.durum === "mesaj") {
    return (
      <p data-katilim="mesaj" className="text-body-md text-muted-foreground">
        {model.mesaj}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <p
          data-katilim="devam"
          className="font-heading text-heading-lg text-foreground tabular-nums"
        >
          {model.devam}
        </p>
        <p className="text-label text-muted-foreground">
          {KATILIM_ETIKETLERI.devam}
        </p>
      </div>
      <p className="text-body-md text-muted-foreground">
        <span
          data-katilim="aktif-ekip"
          className="font-heading text-heading-sm text-foreground tabular-nums"
        >
          {model.aktifEkip}
        </span>{" "}
        {KATILIM_ETIKETLERI.aktifEkip}
      </p>
    </div>
  );
}
