"use client";

import { use, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { PencereBaslikYuvasi } from "./SayfaPenceresi";

/** Üst şeritteki başlık yuvasının kimliği (app/layout.tsx). */
export const UST_SERIT_YUVASI = "ust-serit-baslik";

const abone = () => () => {};
const yuvayiBul = () => document.getElementById(UST_SERIT_YUVASI);
const sunucuda = () => null;

/**
 * Sayfa başlığını üst şeride (app/layout.tsx) taşır (deneme/ui-ux). Yuva
 * tarayıcıda bulunur; sunucuda başlık çizilmez. Ekran bir sayfa penceresinin
 * (components/SayfaPenceresi.tsx) içindeyse başlık pencerenin başlık şeridine
 * taşınır.
 */
export function UstSeritBasligi({ children }: { children: ReactNode }) {
  const pencere = use(PencereBaslikYuvasi);
  const yuva = useSyncExternalStore(abone, yuvayiBul, sunucuda);
  const hedef = pencere ? pencere.yuva : yuva;
  return hedef ? createPortal(children, hedef) : null;
}
