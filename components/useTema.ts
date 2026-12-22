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

/**
 * Yeni görünümü `kaynak`tan daire olarak açar (globals.css · tema-ac).
 * Tarayıcı desteklemiyorsa ya da hareket azaltılmışsa tema hemen değişir.
 */
function gecisleUygula(tema: Tema, kaynak: Element | null): void {
  const kok = document.documentElement;
  const uygula = () => temayiUygula(kok, tema);
  if (
    !kaynak ||
    !document.startViewTransition ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    uygula();
    return;
  }
  const { left, top, width, height } = kaynak.getBoundingClientRect();
  kok.style.setProperty("--tema-x", `${left + width / 2}px`);
  kok.style.setProperty("--tema-y", `${top + height / 2}px`);
  kok.dataset.temaGecisi = "";
  const gecis = document.startViewTransition(uygula);
  const bitir = () => {
    delete kok.dataset.temaGecisi;
  };
  // Üst üste seçimde önceki geçiş iptal olur; bu bir hata değildir.
  gecis.ready.catch(() => {});
  gecis.finished.then(bitir, bitir);
}

/** Temayı uygular (seçilen örnekten açılarak) ve localStorage'a yazar. */
export function temaSec(tema: Tema, kaynak: Element | null = null): void {
  gecisleUygula(tema, kaynak);
  try {
    localStorage.setItem(TEMA_ANAHTARI, tema);
  } catch {
    // localStorage kapalıysa seçim yalnızca bu sayfada geçerli kalır.
  }
}
