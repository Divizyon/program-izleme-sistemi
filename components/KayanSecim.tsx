"use client";

import {
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

/**
 * Bölümlü seçici (segmented) için yumuşak kayan seçim (deneme/ui-ux). Seçim
 * tuşu, seçilen seçeneğe yumuşakça kayar; başka hareket yoktur.
 *
 * Seçenekler (bağlantı ya da düğme) olduğu gibi `children` olarak gelir;
 * seçili olan `aria-current` ya da `aria-pressed="true"` ile bulunur. Seçili
 * seçeneğin kendi zemini globals.css'te (.kayan-secim) şeffaf yapılır; zemini
 * bu tuş verir. Tıklanınca tuş sayfa yanıtını beklemeden kayar.
 *
 * Hafif tutuldu: gözcü (MutationObserver) yok; yer her çizimde ve
 * tıklamada bir kez ölçülür. Hareketi azaltma tercihinde kaymaz.
 */

const SECILI =
  ':scope > :not([data-kayan-tus])[aria-current]:not([aria-current="false"]), :scope > :not([data-kayan-tus])[aria-pressed="true"]';

export function KayanSecim({
  as: Etiket = "nav",
  tusSinifi = "bg-card shadow-card",
  className = "",
  children,
  ...geri
}: {
  as?: "nav" | "div";
  /** Kayan tuşun zemini (token sınıfları). */
  tusSinifi?: string;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<"nav">, "children" | "className">) {
  const kapRef = useRef<HTMLElement | null>(null);
  const tusRef = useRef<HTMLSpanElement | null>(null);

  const yerlestir = (el: Element | null) => {
    const tus = tusRef.current;
    if (!tus || !(el instanceof HTMLElement)) return;
    tus.style.transform = `translateX(${el.offsetLeft}px)`;
    tus.style.top = `${el.offsetTop}px`;
    tus.style.width = `${el.offsetWidth}px`;
    tus.style.height = `${el.offsetHeight}px`;
    tus.style.opacity = "1";
  };

  // Her çizimde seçili seçeneğe (seçim dışarıdan değişmiş olabilir).
  useLayoutEffect(() => {
    yerlestir(kapRef.current?.querySelector(SECILI) ?? null);
  });

  return (
    <Etiket
      ref={(el: HTMLElement | null) => {
        kapRef.current = el;
      }}
      className={`kayan-secim relative isolate ${className}`}
      onClickCapture={(e) => {
        const el = (e.target as Element).closest("a, button");
        if (el && el.parentElement === kapRef.current) yerlestir(el);
      }}
      {...geri}
    >
      <span
        ref={tusRef}
        data-kayan-tus=""
        aria-hidden="true"
        className={`pointer-events-none absolute start-0 -z-10 rounded-full opacity-0 transition-[transform,width] duration-300 ease-out motion-reduce:transition-none ${tusSinifi}`}
      />
      {children}
    </Etiket>
  );
}
