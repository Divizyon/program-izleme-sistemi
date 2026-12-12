"use client";

import { useState } from "react";

import type { Gun } from "@/lib/devam";
import { FILTRE_PARAMETRELERI, type TarihFiltresi } from "@/lib/ortak-filtre";
import { formatGun } from "@/lib/tarih";
import { seciciSinirlari, type ProgramSiniri } from "@/lib/tarih-araligi";

import { Ikon } from "./Ikon";

const ALAN =
  "h-10 rounded-full border border-border bg-muted px-4 text-body-md text-foreground tabular-nums transition-colors duration-200 hover:bg-muted-hover focus-visible:border-ring focus-visible:bg-card";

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
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-3 font-heading text-heading-sm text-foreground">
        Tarih
      </legend>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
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
        <span
          aria-hidden="true"
          className="flex h-10 items-center text-muted-foreground"
        >
          <Ikon ad="ok" />
        </span>
        <label className="flex flex-col gap-1 text-label text-muted-foreground">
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
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm text-muted-foreground tabular-nums">
        <span className="inline-flex items-center gap-1.5">
          <Ikon ad="takvim" className="size-3.5" />
          <span className="text-foreground">
            {baslangic && bitis
              ? `Seçili: ${formatGun(baslangic)} – ${formatGun(bitis)}`
              : "Seçili: Tüm Program"}
          </span>
        </span>
        {sinir && (
          <span>
            · Program: {formatGun(sinir.ilk)} – {formatGun(sinir.son)}
          </span>
        )}
      </p>
    </fieldset>
  );
}
