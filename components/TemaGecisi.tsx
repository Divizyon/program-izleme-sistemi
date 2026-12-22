"use client";

import { digerMod } from "@/lib/tema";

import { moduSec, useMod } from "./useMod";

/**
 * Üst bardaki Gündüz/Gece anahtarı (DESIGN_RULES §11, 195). Kaydırmalı ve
 * sade: gündüzde sol, gecede sağ; tek renk vurgusu tuştaki güneş/ay
 * simgesindeki marka sarısı. Seçim localStorage'da saklanır; ilk yüklemede
 * modu app/layout.tsx'teki satır içi betik uygular.
 */
export function TemaGecisi() {
  const mod = useMod();
  const gece = mod === "gece";
  const etiket = gece ? "Gündüz moduna geç" : "Gece moduna geç";

  return (
    <button
      type="button"
      role="switch"
      data-tur="tema"
      aria-checked={gece}
      aria-label="Gece modu"
      title={etiket}
      onClick={() => moduSec(digerMod(mod))}
      className="group/anahtar inline-flex h-11 shrink-0 items-center px-1"
    >
      {/* Oval anahtar ve yuvarlak tuş (195, kullanıcı revizesi; görevdeki
          öneri "beyaz yuvarlak"). */}
      <span
        aria-hidden="true"
        // tasarim-kurallari-yoksay: anahtar oval (195, kullanıcı isteği; görevde "beyaz yuvarlak")
        className={`flex h-8 w-14 items-center rounded-full border border-border p-0.5 transition-colors duration-200 ease-out motion-reduce:transition-none ${
          gece ? "bg-siyah" : "bg-gri-dolgu group-hover/anahtar:bg-muted-hover"
        }`}
      >
        <span
          // tasarim-kurallari-yoksay: anahtarın tuşu yuvarlak (195, kullanıcı isteği)
          className={`flex size-6 items-center justify-center rounded-full bg-page-acik transition-transform duration-300 ease-out motion-reduce:transition-none ${
            gece ? "translate-x-6.5" : "translate-x-0"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4 stroke-brand"
          >
            {gece ? (
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
            ) : (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </>
            )}
          </svg>
        </span>
      </span>
    </button>
  );
}
