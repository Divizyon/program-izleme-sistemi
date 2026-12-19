"use client";

import { useEffect, useLayoutEffect } from "react";

import {
  ISKELET_ANAHTARI,
  iskeletBoyutuOku,
  iskeletBoyutuYaz,
} from "./iskelet-boyutu";

/**
 * İskelette: kayıtlı gerçek boyutu uygular. Sunucudan gelen ilk boyamada
 * betik (ISKELET_BETIGI) yapar; bu bileşen istemci geçişlerinde (menüden
 * tıklayınca iskelet tarayıcıda çizilir, betik çalışmaz) boyamadan önce uygular.
 */
export function IskeletBoyutuUygula() {
  useLayoutEffect(() => {
    try {
      const agac = document.querySelector<HTMLElement>("[data-iskelet-agac]");
      const trend = document.querySelector<HTMLElement>("[data-iskelet-trend]");
      if (!agac || !trend) return;
      const boyut = iskeletBoyutuOku(
        localStorage.getItem(ISKELET_ANAHTARI),
        agac.offsetWidth,
      );
      if (!boyut) return;
      agac.style.minHeight = `${boyut.agac}px`;
      trend.style.minHeight = `${boyut.trend}px`;
    } catch {
      // localStorage kapalıysa varsayılan boyut kalır.
    }
  }, []);
  return null;
}

/**
 * Gerçek ekranda: ağaç ve trend kutularının yüksekliğini (kapalı dallarla,
 * ölçek dahil) yalnız sayı olarak kaydeder; kişiye özel veri yazılmaz.
 * Squad ya da kişi sayısı değişince yeniden ölçülür.
 */
export function IskeletBoyutuKaydet({
  ekipSayisi,
  kisiSayisi,
}: {
  ekipSayisi: number;
  kisiSayisi: number;
}) {
  useEffect(() => {
    const kare = requestAnimationFrame(() => {
      try {
        const agac = document.querySelector<HTMLElement>(
          "[data-katilimcilar-agac-kutusu]",
        );
        const trend = document.querySelector<HTMLElement>(
          "[data-katilimcilar-trend-kutusu]",
        );
        if (!agac || !trend) return;
        const metin = iskeletBoyutuYaz(
          agac.getBoundingClientRect().height,
          trend.getBoundingClientRect().height,
          agac.offsetWidth,
        );
        if (metin) localStorage.setItem(ISKELET_ANAHTARI, metin);
      } catch {
        // localStorage kapalıysa kayıt yapılmaz.
      }
    });
    return () => cancelAnimationFrame(kare);
  }, [ekipSayisi, kisiSayisi]);
  return null;
}
