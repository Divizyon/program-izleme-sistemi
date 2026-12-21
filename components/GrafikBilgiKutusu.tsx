"use client";

import { useState, type ReactNode } from "react";

interface Bilgi {
  baslik: string;
  satirlar: string[];
}

/**
 * Grafiğin sağında bilgi kutusu (deneme/ui-ux): fare bir günün üzerine
 * gelince o günün tarihi ve serilerin kesin oranları burada görünür (tarayıcı
 * ipucunun yerine). Grafik sunucuda çizilir; günün grubu `data-baslik` ve
 * `data-satirlar` (satırlar "\n" ile ayrılır) taşır.
 */
export function GrafikBilgiKutusu({
  children,
  bosMetin,
}: {
  children: ReactNode;
  bosMetin: string;
}) {
  const [bilgi, setBilgi] = useState<Bilgi | null>(null);

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div
        className="w-full min-w-0 lg:max-w-2xl"
        onPointerOver={(e) => {
          const hedef = (e.target as Element).closest<HTMLElement | SVGElement>(
            "[data-baslik]",
          );
          if (!hedef) return;
          setBilgi({
            baslik: hedef.dataset.baslik ?? "",
            satirlar: (hedef.dataset.satirlar ?? "").split("\n"),
          });
        }}
        onPointerLeave={() => setBilgi(null)}
      >
        {children}
      </div>
      {/* Kutu yalnız bir günün üzerine gelince belirir; yeri ayrılmış
          kalır, grafik kaymaz. */}
      <aside
        aria-live="polite"
        className={`flex min-h-24 w-full flex-col gap-1.5 rounded-md border border-border bg-card p-4 shadow-card transition-opacity duration-150 ease-out motion-reduce:transition-none lg:mt-7 lg:w-60 lg:shrink-0 ${
          bilgi ? "opacity-100" : "invisible opacity-0"
        }`}
      >
        {bilgi ? (
          <>
            <p className="font-heading text-heading-sm text-foreground tabular-nums">
              {bilgi.baslik}
            </p>
            {bilgi.satirlar.map((s) => (
              <p key={s} className="text-body-md text-foreground tabular-nums">
                {s}
              </p>
            ))}
          </>
        ) : (
          <p className="sr-only">{bosMetin}</p>
        )}
      </aside>
    </div>
  );
}
