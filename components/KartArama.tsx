import { FiltreFormu } from "./FiltreFormu";
import Link from "next/link";

import { ARAMA_PARAMETRESI } from "@/lib/kart-arama";

/**
 * Kart listesi arama kutusu · T-56.1. GET formudur: aranan metin adrese
 * (?ara=…) yazılır, liste sunucuda süzülür; JavaScript gerektirmez, varken
 * tam sayfa yüklemesi yapmaz (FiltreFormu, next/link, T-0.18). Adresteki
 * diğer parametreler (ör. program, ekip) gizli alanlarla korunur.
 */
export function KartArama({
  arama,
  korunan,
}: {
  arama: string;
  /** Aramayla birlikte adreste kalacak parametreler. */
  korunan: Record<string, string>;
}) {
  const temizleAdresi = `?${new URLSearchParams(korunan).toString()}`;
  return (
    <FiltreFormu role="search" className="flex flex-wrap items-end gap-3">
      {Object.entries(korunan).map(([ad, deger]) => (
        <input key={ad} type="hidden" name={ad} value={deger} />
      ))}
      <label className="flex flex-col gap-1 text-label text-muted-foreground">
        US kimliği ya da başlık
        <input
          type="search"
          name={ARAMA_PARAMETRESI}
          defaultValue={arama}
          placeholder="Ör. US-55 ya da başlıktan bir kelime"
          className="min-w-64 rounded-sm border-2 border-border bg-muted px-3 py-1.5 text-body-md text-foreground focus-visible:border-ring"
        />
      </label>
      <button
        type="submit"
        // İkincil buton: ekranın tek birincil butonu filtre formundadır
        // (DESIGN_RULES §8).
        className="inline-flex h-8 items-center justify-center rounded-sm bg-muted px-3 text-body-md font-medium text-foreground hover:bg-muted-hover"
      >
        Ara
      </button>
      {arama !== "" && (
        <Link
          href={temizleAdresi}
          scroll={false}
          prefetch={false}
          className="inline-flex h-8 items-center justify-center rounded-sm bg-muted text-body-md text-foreground hover:bg-muted-hover px-3 font-medium"
        >
          Aramayı temizle
        </Link>
      )}
    </FiltreFormu>
  );
}
