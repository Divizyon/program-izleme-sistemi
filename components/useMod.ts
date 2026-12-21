"use client";

import { useSyncExternalStore } from "react";

import { MOD_ANAHTARI, VARSAYILAN_MOD, modMu, type Mod } from "@/lib/tema";

// Gündüz / Gece modunun tek istemci kaynağı (DESIGN_RULES §11). Üst bardaki
// Gündüz/Gece anahtarı ve ayarlar modalının Görünüm bölümü (181) aynı değeri okur ve
// yazar; biri değişince öteki de güncellenir (<html data-mode> izlenir).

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

/** Şu anki mod; değişince bileşen yeniden çizilir. */
export function useMod(): Mod {
  return useSyncExternalStore(abone, anlikMod, () => VARSAYILAN_MOD);
}

/** Modu hemen uygular ve localStorage'a yazar. */
export function moduSec(mod: Mod): void {
  document.documentElement.setAttribute("data-mode", mod);
  try {
    localStorage.setItem(MOD_ANAHTARI, mod);
  } catch {
    // localStorage kapalıysa seçim yalnızca bu sayfada geçerli kalır.
  }
}
