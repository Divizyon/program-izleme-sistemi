"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, type ReactNode } from "react";

import type { RaporGorunumu } from "./RaporSeridi";

// Raporlar'ın görünümleri (Aylık rapor, Sprint raporu) arasında kart çevirme
// geçişi. Öteki raporun düğmesine basınca içerik dikey eksende dönerek arkaya
// kapanır, adres ondan sonra değişir; yeni rapor arka yüzden dönerek açılır.
// Aylık rapordan sprint raporuna giderken sola, geri dönerken sağa döner. Üst
// şerit (dönem kartı) de içerikle birlikte döner (Esad, 21 Aralık). Bir önceki görünüm oturum deposunda
// (sessionStorage) tutulur: ilk açılışta ya da yenilemede animasyon oynamaz.
// Hareketi azaltma tercihinde hiç oynamaz. Kişisel veri tutulmaz.

const SIRA: Record<RaporGorunumu, number> = { aylik: 0, sprint: 1 };
const ANAHTAR = "raporlar-gorunum";
/** Çıkış animasyonu (globals.css · rapor-cik-*) biraz aşılınca adres değişir. */
const CIKIS_SURESI = 300;

export type GecisYonu = "ileri" | "geri" | null;

/** Önceki görünümden bu görünüme geçişin yönü; geçiş yoksa null. */
export function gecisYonu(
  onceki: string | null,
  simdiki: RaporGorunumu,
): GecisYonu {
  if (onceki === null || onceki === simdiki || !(onceki in SIRA)) return null;
  return SIRA[simdiki] > SIRA[onceki as RaporGorunumu] ? "ileri" : "geri";
}

const CIKIS = {
  ileri: "motion-safe:animate-rapor-cik-ileri",
  geri: "motion-safe:animate-rapor-cik-geri",
} as const;
const GIRIS = {
  ileri: "motion-safe:animate-rapor-gir-ileri",
  geri: "motion-safe:animate-rapor-gir-geri",
} as const;
const HEPSI = [CIKIS.ileri, CIKIS.geri, GIRIS.ileri, GIRIS.geri];

function hareketAzaltilmis() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function oynat(oge: HTMLElement, sinif: string) {
  oge.classList.remove(...HEPSI);
  void oge.offsetWidth; // animasyonu baştan başlatır
  oge.classList.add(sinif);
}

/** Görünümün değişen içeriği; görünüme her gelişte arka yüzden dönerek açılır. */
export function RaporGecisi({
  gorunum,
  children,
}: {
  gorunum: RaporGorunumu;
  children: ReactNode;
}) {
  const kutu = useRef<HTMLDivElement>(null);

  // Boyamadan önce çalışır: içerik önce düz görünüp sonra dönmez.
  useLayoutEffect(() => {
    let onceki: string | null = null;
    try {
      onceki = sessionStorage.getItem(ANAHTAR);
      sessionStorage.setItem(ANAHTAR, gorunum);
    } catch {
      // Depo kapalıysa animasyonsuz devam edilir.
    }
    const oge = kutu.current;
    if (!oge) return;
    const yon = gecisYonu(onceki, gorunum);
    if (yon && !hareketAzaltilmis()) oynat(oge, GIRIS[yon]);
    // Geçiş yoksa yalnız kalmış bir çıkış (kapalı kart) temizlenir; süren
    // giriş animasyonuna dokunulmaz (efekt geliştirmede iki kez çalışır).
    else oge.classList.remove(CIKIS.ileri, CIKIS.geri);
  }, [gorunum]);

  return (
    <div ref={kutu} data-rapor-gecis="" className="flex flex-col gap-5">
      {children}
    </div>
  );
}

/**
 * Görünüm düğmesi: önce içeriği çevirip kapatır, sonra adrese gider.
 * Yeni sekmede açma (Ctrl/Cmd) ve hareketi azaltma tercihi olağan çalışır.
 */
export function GecisBaglantisi({
  href,
  nereden,
  nereye,
  className,
  children,
}: {
  href: string;
  nereden: RaporGorunumu;
  nereye: RaporGorunumu;
  className: string;
  children: ReactNode;
}) {
  const router = useRouter();

  return (
    <Link
      href={href}
      className={className}
      onNavigate={(e) => {
        const oge = document.querySelector<HTMLElement>("[data-rapor-gecis]");
        const yon = gecisYonu(nereden, nereye);
        if (!oge || !yon || hareketAzaltilmis()) return;
        e.preventDefault();
        oynat(oge, CIKIS[yon]);
        window.setTimeout(() => router.push(href), CIKIS_SURESI);
      }}
    >
      {children}
    </Link>
  );
}
