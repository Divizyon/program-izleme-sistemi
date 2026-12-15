import { FiltreFormu } from "@/components/FiltreFormu";
import Link from "next/link";

import { Ikon } from "@/components/Ikon";
import type { Gun } from "@/lib/devam";
import { formatGun } from "@/lib/tarih";
import { EKRANLAR } from "@/lib/yetki";

const HAREKET =
  "transition-[translate,background-color] duration-200 ease-out hover:-translate-y-px motion-reduce:transition-none";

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
        <label className="flex flex-col gap-1.5 text-label text-muted-foreground">
          Değerlendirme tarihi
          <input
            type="date"
            name="tarih"
            defaultValue={secilenGun}
            max={bugun}
            className="h-10 rounded-full border border-border bg-card px-4 text-body-md text-foreground tabular-nums focus-visible:border-ring"
          />
        </label>
        <button
          type="submit"
          className={`group/goster inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand ps-5 pe-4 text-body-md font-medium text-primary-foreground shadow-card hover:bg-primary-hover ${HAREKET}`}
        >
          Göster
          <span className="transition-transform duration-200 ease-out group-hover/goster:translate-x-0.5 motion-reduce:transition-none">
            <Ikon ad="ok" />
          </span>
        </button>
      </FiltreFormu>

      {gecmisMi && (
        <>
          <span className="inline-flex h-10 items-center gap-2 rounded-full bg-warning-subtle px-4 text-body-sm text-foreground tabular-nums">
            <Ikon ad="takvim" className="size-4" />
            Geçmiş gün özeti: {formatGun(secilenGun)}
          </span>
          <Link
            href={EKRANLAR.plan_ozeti.adres}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-card px-4 text-body-md font-medium text-foreground hover:bg-muted ${HAREKET}`}
          >
            <Ikon ad="yenile" className="size-4" />
            Bugüne dön
          </Link>
        </>
      )}
    </div>
  );
}
