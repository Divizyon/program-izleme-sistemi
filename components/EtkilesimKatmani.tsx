"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Sitenin etkileşim katmanı (deneme/ui-ux). Kök düzende bir kez çizilir.
 *
 * 1. Zemin ağı: sayfanın arkasında yavaşça süzülen kare noktalar ve onları
 *    bağlayan ince çizgiler (canvas). Renk başlık token'ından (gündüz
 *    Riviera Blue, gece açık metin) okunur. İmleç yaklaşınca noktalar hafifçe
 *    kaçar, imlece turuncu çizgiler uzanır, imlecin çevresinde yumuşak bir
 *    ışık belirir. Sayfa kaydırıldıkça ağ daha yavaş kayar (parallax).
 * 2. Kart ışığı: imlecin üzerinde olduğu `.kart`a imlecin yeri (--mx / --my)
 *    yazılır; ışık çerçevesi oradan parlar (globals.css). Kart yerinden
 *    oynamaz.
 *
 * Zemin ağı yalnız giriş ekranında (/giris) çizilir (deneme/ui-ux, 15
 * Aralık); öbür sayfalarda zemin durağan, kart ışığı her yerde çalışır.
 *
 * Performans: tek bir pointermove dinleyicisi, tek bir çizim döngüsü; sekme
 * gizliyken durur; piksel yoğunluğu 1,5 ile sınırlı; nokta sayısı ekran
 * alanına göre (en çok 110). Hareketi azaltma tercihinde ağ bir kez durağan
 * çizilir.
 */

const AZALT = "(prefers-reduced-motion: reduce)";
const INCE_IMLEC = "(hover: hover) and (pointer: fine)";

const BAG_UZAKLIGI = 132; // iki nokta bu uzaklıkta bağlanır (px)
const IMLEC_ALANI = 170; // imlecin etki yarıçapı (px)
const PARALLAX = 0.12; // ağ, sayfa kaydırmasının bu oranında kayar

interface Nokta {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Kendi taban hızı: itilen nokta yavaşça buna döner. */
  tx: number;
  ty: number;
  boy: number;
}

/** Token'ın değeri (ör. "#183451"); canvas CSS rengini olduğu gibi alır. */
function tokenOku(ad: string, yedek: string) {
  const deger = getComputedStyle(document.documentElement)
    .getPropertyValue(ad)
    .trim();
  return deger || yedek;
}

/** Aynı rengin neredeyse saydam hâli (geçişin bitiş durağı). */
const solgun = (renk: string) => `color-mix(in srgb, ${renk} 1%, transparent)`;

export function EtkilesimKatmani() {
  const tuvalRef = useRef<HTMLCanvasElement | null>(null);
  const agVar = usePathname() === "/giris";

  useEffect(() => {
    const tuval = tuvalRef.current;
    const ctx = tuval?.getContext("2d");
    if (!tuval || !ctx) return;

    const azaltSorgusu = window.matchMedia(AZALT);
    const inceImlec = window.matchMedia(INCE_IMLEC).matches;

    let genislik = 0;
    let yukseklik = 0;
    let noktalar: Nokta[] = [];
    let cizgiRengi = "gray";
    let isikRengi = "gray";
    let gece = false;

    const imlec = { x: -9999, y: -9999, var: false };
    let hedef: EventTarget | null = null;
    let cizimIstegi = 0;
    let kartIstegi = 0;
    let calisiyor = false;

    function renkleriOku() {
      gece = document.documentElement.dataset.mode === "gece";
      cizgiRengi = tokenOku("--color-baslik", cizgiRengi);
      isikRengi = tokenOku("--color-brand", isikRengi);
    }

    function boyutla() {
      const oran = Math.min(window.devicePixelRatio || 1, 1.5);
      genislik = window.innerWidth;
      yukseklik = window.innerHeight;
      tuval!.width = Math.round(genislik * oran);
      tuval!.height = Math.round(yukseklik * oran);
      ctx!.setTransform(oran, 0, 0, oran, 0, 0);

      const sayi = Math.min(110, Math.round((genislik * yukseklik) / 15000));
      noktalar = Array.from({ length: sayi }, () => {
        const aci = Math.random() * Math.PI * 2;
        const hiz = 0.12 + Math.random() * 0.22;
        const vx = Math.cos(aci) * hiz;
        const vy = Math.sin(aci) * hiz;
        return {
          x: Math.random() * genislik,
          y: Math.random() * yukseklik,
          vx,
          vy,
          tx: vx,
          ty: vy,
          boy: Math.random() < 0.18 ? 3 : 2,
        };
      });
    }

    function ciz(hareketli: boolean) {
      const c = ctx!;
      c.clearRect(0, 0, genislik, yukseklik);
      if (!agVar) return;
      const guc = gece ? 0.55 : 1;
      const kayma = (window.scrollY * PARALLAX) % yukseklik;

      // İmlecin çevresindeki yumuşak ışık.
      if (imlec.var) {
        const isik = c.createRadialGradient(
          imlec.x,
          imlec.y,
          0,
          imlec.x,
          imlec.y,
          IMLEC_ALANI * 1.6,
        );
        isik.addColorStop(0, isikRengi);
        isik.addColorStop(1, solgun(isikRengi));
        c.globalAlpha = 0.16 * guc;
        c.fillStyle = isik;
        c.fillRect(
          imlec.x - IMLEC_ALANI * 1.6,
          imlec.y - IMLEC_ALANI * 1.6,
          IMLEC_ALANI * 3.2,
          IMLEC_ALANI * 3.2,
        );
      }

      // Konumlar: hareket, imleçten kaçma, kenarlarda sarma.
      const px: number[] = new Array(noktalar.length);
      const py: number[] = new Array(noktalar.length);
      for (let i = 0; i < noktalar.length; i++) {
        const n = noktalar[i];
        if (hareketli) {
          if (imlec.var) {
            const dx = n.x - imlec.x;
            const dy = n.y - kayma - imlec.y;
            const d = Math.hypot(dx, dy);
            if (d < IMLEC_ALANI && d > 0.1) {
              const it = (1 - d / IMLEC_ALANI) * 0.35;
              n.vx += (dx / d) * it;
              n.vy += (dy / d) * it;
            }
          }
          // Taban hızına yavaşça dön.
          n.vx = n.vx * 0.95 + n.tx * 0.05;
          n.vy = n.vy * 0.95 + n.ty * 0.05;
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < -10) n.x = genislik + 10;
          else if (n.x > genislik + 10) n.x = -10;
          if (n.y < -10) n.y = yukseklik + 10;
          else if (n.y > yukseklik + 10) n.y = -10;
        }
        px[i] = n.x;
        let y = n.y - kayma;
        if (y < -10) y += yukseklik + 20;
        py[i] = y;
      }

      // Noktalar arası çizgiler.
      c.lineWidth = 1;
      c.strokeStyle = cizgiRengi;
      for (let i = 0; i < noktalar.length; i++) {
        for (let j = i + 1; j < noktalar.length; j++) {
          const dx = px[i] - px[j];
          const dy = py[i] - py[j];
          if (Math.abs(dx) > BAG_UZAKLIGI || Math.abs(dy) > BAG_UZAKLIGI)
            continue;
          const d = Math.hypot(dx, dy);
          if (d >= BAG_UZAKLIGI) continue;
          c.globalAlpha = (1 - d / BAG_UZAKLIGI) * 0.2 * guc;
          c.beginPath();
          c.moveTo(px[i], py[i]);
          c.lineTo(px[j], py[j]);
          c.stroke();
        }
      }

      // İmlece uzanan turuncu çizgiler.
      if (imlec.var) {
        c.strokeStyle = isikRengi;
        for (let i = 0; i < noktalar.length; i++) {
          const d = Math.hypot(px[i] - imlec.x, py[i] - imlec.y);
          if (d >= IMLEC_ALANI) continue;
          c.globalAlpha = (1 - d / IMLEC_ALANI) * 0.55 * guc;
          c.beginPath();
          c.moveTo(px[i], py[i]);
          c.lineTo(imlec.x, imlec.y);
          c.stroke();
        }
      }

      // Kare noktalar; imlece yakın olanlar turuncu ve biraz büyük.
      for (let i = 0; i < noktalar.length; i++) {
        const boy = noktalar[i].boy;
        const d = imlec.var
          ? Math.hypot(px[i] - imlec.x, py[i] - imlec.y)
          : Infinity;
        if (d < IMLEC_ALANI) {
          c.globalAlpha = 0.9 * guc;
          c.fillStyle = isikRengi;
          const b = boy + 1.5 * (1 - d / IMLEC_ALANI);
          c.fillRect(px[i] - b / 2, py[i] - b / 2, b, b);
        } else {
          c.globalAlpha = 0.45 * guc;
          c.fillStyle = cizgiRengi;
          c.fillRect(px[i] - boy / 2, py[i] - boy / 2, boy, boy);
        }
      }
      c.globalAlpha = 1;
    }

    function dongu() {
      if (!calisiyor) return;
      ciz(true);
      cizimIstegi = requestAnimationFrame(dongu);
    }

    function baslat() {
      cancelAnimationFrame(cizimIstegi);
      if (!agVar || azaltSorgusu.matches) {
        calisiyor = false;
        ciz(false);
        return;
      }
      if (document.hidden) return;
      calisiyor = true;
      cizimIstegi = requestAnimationFrame(dongu);
    }

    function durdur() {
      calisiyor = false;
      cancelAnimationFrame(cizimIstegi);
    }

    // ---- Kart ışığı: imlecin kart üzerindeki yeri ----
    function kartiGuncelle() {
      kartIstegi = 0;
      if (!(hedef instanceof Element)) return;
      const kart = hedef.closest(".kart") as HTMLElement | null;
      if (!kart) return;
      const r = kart.getBoundingClientRect();
      kart.style.setProperty("--mx", `${imlec.x - r.left}px`);
      kart.style.setProperty("--my", `${imlec.y - r.top}px`);
    }

    function imlecHareketi(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      imlec.x = e.clientX;
      imlec.y = e.clientY;
      imlec.var = true;
      hedef = e.target;
      if (!kartIstegi) kartIstegi = requestAnimationFrame(kartiGuncelle);
    }

    function imlecCikti() {
      imlec.var = false;
      hedef = null;
      if (!kartIstegi) kartIstegi = requestAnimationFrame(kartiGuncelle);
      if (!calisiyor) ciz(false);
    }

    function gorunurluk() {
      if (document.hidden) durdur();
      else baslat();
    }

    function yenidenBoyutla() {
      boyutla();
      if (!calisiyor) ciz(false);
    }

    // Gündüz / Gece geçişinde renkler yeniden okunur.
    const modGozcusu = new MutationObserver(() => {
      renkleriOku();
      if (!calisiyor) ciz(false);
    });
    modGozcusu.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-mode"],
    });

    renkleriOku();
    boyutla();
    baslat();

    if (inceImlec) {
      window.addEventListener("pointermove", imlecHareketi, { passive: true });
      document.documentElement.addEventListener("pointerleave", imlecCikti);
    }
    window.addEventListener("resize", yenidenBoyutla);
    document.addEventListener("visibilitychange", gorunurluk);
    azaltSorgusu.addEventListener("change", baslat);

    return () => {
      durdur();
      cancelAnimationFrame(kartIstegi);
      modGozcusu.disconnect();
      window.removeEventListener("pointermove", imlecHareketi);
      document.documentElement.removeEventListener("pointerleave", imlecCikti);
      window.removeEventListener("resize", yenidenBoyutla);
      document.removeEventListener("visibilitychange", gorunurluk);
      azaltSorgusu.removeEventListener("change", baslat);
    };
  }, [agVar]);

  return (
    <canvas
      ref={tuvalRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-1 size-full"
    />
  );
}
