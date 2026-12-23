"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";

import { ekranTuru } from "./ekran-turlari";
import { TanitimTuru } from "./TanitimTuru";

export function EkranTuruDugmesi() {
  const yol = usePathname();
  const adimlar = ekranTuru(yol);
  // Açık turun adresi: sayfa değişirse tur kendiliğinden kapanır.
  const [acikYol, setAcikYol] = useState<string | null>(null);
  const kapat = useCallback(() => setAcikYol(null), []);
  if (!adimlar) return null;

  return (
    <>
      <button
        type="button"
        data-tur="ekran-turu"
        aria-label="Bu ekranın turunu başlat"
        title="Bu ekranı tanıt"
        onClick={() => setAcikYol(yol)}
        className="inline-flex sm:-me-3 size-11 shrink-0 items-center justify-center rounded-kabuk text-foreground transition-colors duration-200 hover:bg-kabuk-uzerine motion-reduce:transition-none"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-6"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M9.4 9.3a2.7 2.7 0 1 1 3.9 2.4c-.8.4-1.3 1-1.3 1.9" />
          <path d="M12 16.8v.1" strokeWidth="2.4" />
        </svg>
      </button>
      {acikYol === yol && <TanitimTuru adimlar={adimlar} kapat={kapat} />}
    </>
  );
}
