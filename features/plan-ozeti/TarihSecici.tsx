import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import type { Gun } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

/**
 * Plan ve gerçekleşme özeti için değerlendirme tarihi seçici (T-40.2, AC-40.3).
 * Geçmiş bir gün seçildiğinde tarih rozeti ve "Bugüne dön" bağlantısı görünür.
 */
export function TarihSecici({
  secilenGun,
  bugun,
}: {
  secilenGun: Gun;
  bugun: Gun;
}) {
  const gecmisMi = secilenGun !== bugun;

  return (
    <div className="flex flex-wrap items-end gap-3">
      <FiltreFormu className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Değerlendirme tarihi
          <input
            type="date"
            name="tarih"
            defaultValue={secilenGun}
            max={bugun}
            className="rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
          />
        </label>
        <button
          type="submit"
          className="inline-flex h-8 items-center justify-center rounded-sm bg-primary px-3 text-body-md text-primary-foreground hover:bg-primary-hover font-medium"
        >
          Göster
        </button>
      </FiltreFormu>

      {gecmisMi && (
        <>
          <span className="rounded-sm bg-muted px-3 py-2 text-body-sm text-foreground tabular-nums">
            Geçmiş gün özeti: {formatGun(secilenGun)}
          </span>
          <Link
            href={EKRANLAR.plan_ozeti.adres}
            className="inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-md text-foreground hover:bg-muted-hover font-medium"
          >
            Bugüne dön
          </Link>
        </>
      )}
    </div>
  );
}
