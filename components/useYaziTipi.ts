"use client";

import { useSyncExternalStore } from "react";

import {
  VARSAYILAN_YAZI,
  YAZI_ANAHTARI,
  yaziTipiMi,
  type YaziTipi,
} from "@/lib/yazi-tipi";

// Seçili yazı tipinin tek istemci kaynağı (DESIGN_RULES §6). Değer <html
// data-yazi>'den okunur (components/useTema.ts ile aynı yöntem).

function abone(bildir: () => void) {
  const gozlemci = new MutationObserver(bildir);
  gozlemci.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-yazi"],
  });
  return () => gozlemci.disconnect();
}

function anlikYazi(): YaziTipi {
  const yazi = document.documentElement.dataset.yazi;
  return yaziTipiMi(yazi) ? yazi : VARSAYILAN_YAZI;
}

/** Şu anki yazı tipi; değişince bileşen yeniden çizilir. */
export function useYaziTipi(): YaziTipi {
  return useSyncExternalStore(abone, anlikYazi, () => VARSAYILAN_YAZI);
}

/** Yazı tipini hemen uygular ve localStorage'a yazar. */
export function yaziTipiSec(yazi: YaziTipi): void {
  document.documentElement.dataset.yazi = yazi;
  try {
    localStorage.setItem(YAZI_ANAHTARI, yazi);
  } catch {
    // localStorage kapalıysa seçim yalnızca bu sayfada geçerli kalır.
  }
}
