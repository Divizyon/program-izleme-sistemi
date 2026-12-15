"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Üst şeritteki başlık yuvasının kimliği (app/layout.tsx). */
export const UST_SERIT_YUVASI = "ust-serit-baslik";

const abone = () => () => {};
const yuvayiBul = () => document.getElementById(UST_SERIT_YUVASI);
const sunucuda = () => null;

/**
 * Sayfa başlığını üst şeride (app/layout.tsx) taşır (deneme/ui-ux). Yuva
 * tarayıcıda bulunur; sunucuda başlık çizilmez.
 */
export function UstSeritBasligi({ children }: { children: ReactNode }) {
  const yuva = useSyncExternalStore(abone, yuvayiBul, sunucuda);
  return yuva ? createPortal(children, yuva) : null;
}
