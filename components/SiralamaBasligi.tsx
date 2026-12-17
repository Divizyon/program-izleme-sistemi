"use client";

import type { MouseEvent } from "react";

import {
  filtreyiDegistir,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";
import { sonrakiYon } from "@/lib/devam-siralamasi";

import { useGuncelFiltre } from "./useGuncelFiltre";

/** Yeni sekme, pencere ya da indirme isteyen tıklama tarayıcıya bırakılır. */
function sadeTiklamaMi(olay: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !olay.defaultPrevented &&
    olay.button === 0 &&
    !olay.metaKey &&
    !olay.ctrlKey &&
    !olay.shiftKey &&
    !olay.altKey
  );
}

/**
 * Sıralanabilir sütun başlığı (T-29.1). Tıklanınca adrese
 * ?sirala=<alan>&yon=… yazılır, diğer filtreler korunur (T-35.0).
 *
 * Sıralama tarayıcıda yapılır (T-0.16): tıklama sunucuya gitmez, adres
 * window.history.replaceState ile güncellenir ve SiralanabilirTablo satırları
 * yeniden dizer. Bağlantının href'i kalır: JavaScript kapalıyken ya da yeni
 * sekmede açılınca sayfa sunucuda aynı sıralamayla gelir.
 */
const SIRALAMA_TUSU =
  "inline-flex size-7 items-center text-body-sm leading-none justify-center transition-[background-color,color,translate] duration-200 ease-out group-hover/sirala:-translate-y-px motion-reduce:transition-none";

/** Ekran yüklenirken sıralama başlığı: aynı yazı ve düğme, tıklanmaz. */
export function SiralamaBasligiIskeleti({
  children,
  className = "px-3 py-2 text-right",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th scope="col" className={className}>
      <span className="inline-flex items-center gap-1.5 text-foreground">
        {children}
        <span
          aria-hidden="true"
          className={`${SIRALAMA_TUSU} bg-card text-muted-foreground`}
        >
          ↕
        </span>
      </span>
    </th>
  );
}

export function SiralamaBasligi({
  filtre,
  alan,
  children,
  className = "px-3 py-2 text-right",
}: {
  filtre: OrtakFiltre;
  alan: string;
  children: React.ReactNode;
  className?: string;
}) {
  const guncel = useGuncelFiltre(filtre);
  const mevcut = guncel.siralama?.alan === alan ? guncel.siralama.yon : null;
  const adres = `?${ortakFiltreSorgusu(
    filtreyiDegistir(guncel, {
      siralama: { alan, yon: sonrakiYon(mevcut) },
    }),
  )}`;

  function sirala(olay: MouseEvent<HTMLAnchorElement>) {
    if (!sadeTiklamaMi(olay)) return;
    olay.preventDefault();
    window.history.replaceState(null, "", adres);
  }

  return (
    <th
      scope="col"
      className={className}
      aria-sort={
        mevcut === "artan"
          ? "ascending"
          : mevcut === "azalan"
            ? "descending"
            : undefined
      }
    >
      {/* Başlık yazısı ve yanındaki yuvarlak düğme tek bağlantı; görünürde
          düz metin + düğme. */}
      <a
        href={adres}
        onClick={sirala}
        title={
          mevcut === "artan"
            ? "Sıralamayı tersine çevir"
            : "En düşükten en yükseğe sırala"
        }
        className="group/sirala inline-flex items-center gap-1.5 text-foreground"
      >
        {children}
        <span
          aria-hidden="true"
          className={`${SIRALAMA_TUSU} ${
            mevcut
              ? "bg-secili text-secili-yazi group-hover/sirala:bg-secili-2"
              : "bg-card text-muted-foreground group-hover/sirala:bg-muted-hover group-hover/sirala:text-foreground"
          }`}
        >
          {mevcut === "artan" ? "↑" : mevcut === "azalan" ? "↓" : "↕"}
        </span>
        <span className="sr-only">
          {mevcut === "artan"
            ? " (en düşükten en yükseğe sıralı; tersine çevir)"
            : " (en düşükten en yükseğe sırala)"}
        </span>
      </a>
    </th>
  );
}
