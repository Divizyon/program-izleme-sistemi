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
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
          Değerlendirme tarihi
          <input
            type="date"
            name="tarih"
            defaultValue={secilenGun}
            max={bugun}
            className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          />
        </label>
        <button
          type="submit"
          className="rounded-sm bg-primary px-4 py-2 text-body-md text-primary-foreground hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Göster
        </button>
      </form>

      {gecmisMi && (
        <>
          <span className="rounded-sm bg-info-subtle px-3 py-2 text-body-sm text-info tabular-nums">
            Geçmiş gün özeti: {formatGun(secilenGun)}
          </span>
          <Link
            href={EKRANLAR.plan_ozeti.adres}
            className="rounded-sm border border-border bg-card px-3 py-2 text-body-md text-primary hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Bugüne dön
          </Link>
        </>
      )}
    </div>
  );
}
