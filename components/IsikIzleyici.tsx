"use client";

import { useEffect } from "react";

/**
 * Kartlarda fareyi izleyen kenar parlaması (deneme/ui-ux; React Bits
 * "MagicBento" uyarlaması, bağımlılıksız). `.bento-kart` sınıflı kartlarda
 * fare yaklaştıkça yalnızca kenar çizgisi marka turuncusuyla parlar; kartın
 * içi boyanmaz.
 *
 * Görünüm globals.css'te; burada yalnızca CSS değişkenleri (--isik-x,
 * --isik-y, --isik-guc) yazılır. Tek bir belge dinleyicisi vardır ve çizim
 * karesi başına en çok bir kez hesaplanır. Dokunmatik ekranda çalışmaz.
 */

// Işığın etki alanı (px): fare kartın bu kadar yakınındaysa kenar parlar.
const ISIK_YARICAPI = 300;

export function IsikIzleyici() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      return;
    }
    let kare = 0;
    let x = 0;
    let y = 0;
    const yanan = new Set<HTMLElement>();

    const hesapla = () => {
      kare = 0;
      const gorunum = window.innerHeight;
      for (const kart of document.querySelectorAll<HTMLElement>(
        ".bento-kart",
      )) {
        const r = kart.getBoundingClientRect();
        if (r.bottom < -ISIK_YARICAPI || r.top > gorunum + ISIK_YARICAPI) {
          continue;
        }
        const dx = Math.max(r.left - x, 0, x - r.right);
        const dy = Math.max(r.top - y, 0, y - r.bottom);
        const guc = Math.max(0, 1 - Math.hypot(dx, dy) / ISIK_YARICAPI);
        if (guc > 0) {
          kart.style.setProperty("--isik-x", `${x - r.left}px`);
          kart.style.setProperty("--isik-y", `${y - r.top}px`);
          kart.style.setProperty("--isik-guc", guc.toFixed(3));
          yanan.add(kart);
        } else if (yanan.has(kart)) {
          kart.style.setProperty("--isik-guc", "0");
          yanan.delete(kart);
        }
      }
    };

    const hareket = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!kare) kare = requestAnimationFrame(hesapla);
    };

    const sondur = () => {
      for (const kart of yanan) kart.style.setProperty("--isik-guc", "0");
      yanan.clear();
    };

    document.addEventListener("pointermove", hareket, { passive: true });
    document.documentElement.addEventListener("pointerleave", sondur);
    return () => {
      cancelAnimationFrame(kare);
      document.removeEventListener("pointermove", hareket);
      document.documentElement.removeEventListener("pointerleave", sondur);
      sondur();
    };
  }, []);

  return null;
}
