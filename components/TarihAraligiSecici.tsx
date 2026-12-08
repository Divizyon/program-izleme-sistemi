"use client";

import { useState } from "react";

import type { Gun } from "@/lib/devam";
import { FILTRE_PARAMETRELERI, type TarihFiltresi } from "@/lib/ortak-filtre";
import { formatGun } from "@/lib/tarih";
import { seciciSinirlari, type ProgramSiniri } from "@/lib/tarih-araligi";

const ALAN =
  "rounded-sm border border-border bg-card px-3 py-2 text-body-md text-foreground tabular-nums focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/**
 * Tarih aralığı seçici (T-36.1). Bir GET formunun içinde kullanılır:
 * `baslangic` ve `bitis` gönderilir, ortak filtre (lib/ortak-filtre.ts) okur.
 * Program dışındaki günler ve bitişten sonraki başlangıç / başlangıçtan önceki
 * bitiş seçilemez (min/max). Tarihler sayıyla gösterilir: GG.AA.YYYY. İki alan
 * da boşsa Tüm Program.
 */
export function TarihAraligiSecici({
  tarih,
  sinir,
}: {
  /** Ortak filtredeki tarih. */
  tarih: TarihFiltresi;
  /** Programın ilk ve son günü; bilinmiyorsa null. */
  sinir: ProgramSiniri | null;
}) {
  const [baslangic, setBaslangic] = useState<Gun | "">(
    tarih.tur === "aralik" ? tarih.baslangic : "",
  );
  const [bitis, setBitis] = useState<Gun | "">(
    tarih.tur === "aralik" ? tarih.bitis : "",
  );
  const s = seciciSinirlari(sinir, baslangic, bitis);

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-label text-muted-foreground">Tarih</legend>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex flex-col gap-1 text-body-sm text-muted-foreground">
          Başlangıç
          <input
            type="date"
            lang="tr"
            name={FILTRE_PARAMETRELERI.baslangic}
            value={baslangic}
            min={s.baslangic.min}
            max={s.baslangic.max}
            onChange={(e) => setBaslangic(e.target.value)}
            className={ALAN}
          />
        </label>
        <label className="flex flex-col gap-1 text-body-sm text-muted-foreground">
          Bitiş
          <input
            type="date"
            lang="tr"
            name={FILTRE_PARAMETRELERI.bitis}
            value={bitis}
            min={s.bitis.min}
            max={s.bitis.max}
            onChange={(e) => setBitis(e.target.value)}
            className={ALAN}
          />
        </label>
      </div>
      <p className="text-body-sm text-muted-foreground tabular-nums">
        {baslangic && bitis
          ? `Seçili: ${formatGun(baslangic)} – ${formatGun(bitis)}`
          : "Seçili: Tüm Program"}
        {sinir &&
          ` · Program: ${formatGun(sinir.ilk)} – ${formatGun(sinir.son)}`}
      </p>
    </fieldset>
  );
}
