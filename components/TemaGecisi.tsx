"use client";

import { digerMod } from "@/lib/tema";

import { moduSec, useMod } from "./useMod";

/**
 * Üst bardaki ☀/☾ geçişi (DESIGN_RULES §11). Seçim localStorage'da saklanır;
 * ilk yüklemede modu app/layout.tsx'teki satır içi betik uygular.
 */
export function TemaGecisi() {
  const mod = useMod();
  const sonraki = digerMod(mod);
  const etiket = sonraki === "gece" ? "Gece moduna geç" : "Gündüz moduna geç";

  return (
    <button
      type="button"
      onClick={() => moduSec(sonraki)}
      aria-label={etiket}
      title={etiket}
      className="inline-flex size-9 items-center justify-center text-heading-md text-foreground hover:bg-muted"
    >
      <span aria-hidden="true">{sonraki === "gece" ? "☾" : "☀"}</span>
    </button>
  );
}
