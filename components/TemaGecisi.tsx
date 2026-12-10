"use client";

import { useSyncExternalStore } from "react";

import {
  MOD_ANAHTARI,
  VARSAYILAN_MOD,
  digerMod,
  modMu,
  type Mod,
} from "@/lib/tema";

// <html data-mode> değişince geçiş düğmesi de güncellenir.
function abone(bildir: () => void) {
  const gozlemci = new MutationObserver(bildir);
  gozlemci.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-mode"],
  });
  return () => gozlemci.disconnect();
}

function anlikMod(): Mod {
  const mod = document.documentElement.getAttribute("data-mode");
  return modMu(mod) ? mod : VARSAYILAN_MOD;
}

/**
 * Üst bardaki ☀/☾ geçişi (DESIGN_RULES §11). Seçim localStorage'da saklanır;
 * ilk yüklemede modu app/layout.tsx'teki satır içi betik uygular.
 */
export function TemaGecisi() {
  const mod = useSyncExternalStore(abone, anlikMod, () => VARSAYILAN_MOD);
  const sonraki = digerMod(mod);
  const etiket = sonraki === "gece" ? "Gece moduna geç" : "Gündüz moduna geç";

  function degistir() {
    document.documentElement.setAttribute("data-mode", sonraki);
    try {
      localStorage.setItem(MOD_ANAHTARI, sonraki);
    } catch {
      // localStorage kapalıysa seçim yalnızca bu sayfada geçerli kalır.
    }
  }

  return (
    <button
      type="button"
      onClick={degistir}
      aria-label={etiket}
      title={etiket}
      className="inline-flex size-9 items-center justify-center rounded-sm text-heading-md text-foreground hover:bg-muted"
    >
      <span aria-hidden="true">{sonraki === "gece" ? "☾" : "☀"}</span>
    </button>
  );
}
