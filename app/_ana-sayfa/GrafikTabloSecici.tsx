"use client";

import { useId, useState, type ReactNode } from "react";

type Gorunum = "grafik" | "tablo";

const SECENEKLER: { deger: Gorunum; ad: string }[] = [
  { deger: "grafik", ad: "Grafik" },
  { deger: "tablo", ad: "Tablo" },
];

/**
 * Kartın içinde "Grafik" ve "Tablo" arasında geçiş (deneme/ui-ux). İki
 * görünüm de sunucuda çizilir; seçilmeyen gizlenir, böylece geri dönünce
 * grafikteki seçimler kaybolmaz. Klavyede sekme düğmeleri ok tuşlarıyla da
 * değişir.
 */
export function GrafikTabloSecici({
  grafik,
  tablo,
}: {
  grafik: ReactNode;
  tablo: ReactNode;
}) {
  const kimlik = useId();
  const [secili, setSecili] = useState<Gorunum>("grafik");

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div
        role="tablist"
        aria-label="Görünüm"
        className="inline-flex self-start bg-muted p-1"
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          const yeni = secili === "grafik" ? "tablo" : "grafik";
          setSecili(yeni);
          document.getElementById(`${kimlik}-${yeni}-sekme`)?.focus();
        }}
      >
        {SECENEKLER.map(({ deger, ad }) => {
          const acik = secili === deger;
          return (
            <button
              key={deger}
              id={`${kimlik}-${deger}-sekme`}
              type="button"
              role="tab"
              aria-selected={acik}
              aria-controls={`${kimlik}-${deger}`}
              tabIndex={acik ? 0 : -1}
              onClick={() => setSecili(deger)}
              className={`h-8 px-4 text-body-sm font-medium transition-colors duration-200 ease-out motion-reduce:transition-none ${
                acik
                  ? "bg-secili text-secili-yazi shadow-card"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {ad}
            </button>
          );
        })}
      </div>
      {SECENEKLER.map(({ deger }) => (
        <div
          key={deger}
          id={`${kimlik}-${deger}`}
          role="tabpanel"
          aria-labelledby={`${kimlik}-${deger}-sekme`}
          hidden={secili !== deger}
          className="min-w-0"
        >
          {deger === "grafik" ? grafik : tablo}
        </div>
      ))}
    </div>
  );
}
