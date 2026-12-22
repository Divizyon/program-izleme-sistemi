"use client";

import { useSyncExternalStore } from "react";

import {
  TEMA_ANAHTARI,
  VARSAYILAN_TEMA,
  temaMi,
  temayiUygula,
  type Tema,
} from "@/lib/tema";

// Seçili temanın tek istemci kaynağı (DESIGN_RULES §11). Değer <html
// data-tema>'dan okunur; Ayarlar › Görünüm'de değişince okuyan bileşenler de
// güncellenir.

function abone(bildir: () => void) {
  const gozlemci = new MutationObserver(bildir);
  gozlemci.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-tema"],
  });
  return () => gozlemci.disconnect();
}

function anlikTema(): Tema {
  const tema = document.documentElement.dataset.tema;
  return temaMi(tema) ? tema : VARSAYILAN_TEMA;
}

/** Şu anki tema; değişince bileşen yeniden çizilir. */
export function useTema(): Tema {
  return useSyncExternalStore(abone, anlikTema, () => VARSAYILAN_TEMA);
}

/** Temayı hemen uygular ve localStorage'a yazar. */
export function temaSec(tema: Tema): void {
  temayiUygula(document.documentElement, tema);
  try {
    localStorage.setItem(TEMA_ANAHTARI, tema);
  } catch {
    // localStorage kapalıysa seçim yalnızca bu sayfada geçerli kalır.
  }
}
