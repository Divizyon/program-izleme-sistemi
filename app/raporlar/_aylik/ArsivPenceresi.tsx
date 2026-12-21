"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { ILK_HUCRE, ILK_HUCRE_ICERIK, SATIR } from "@/components/tablo";

import { IKINCIL_DUGME } from "./dugmeler";

// Rapor arşivi penceresi (tuvaldeki "Rapor arşivi"; aylık ve sprint raporu).
// Geçmiş raporlar en yenisi üstte listelenir; satıra basınca o dönemin
// raporu açılır. Liste altı satır yüksekliğindedir, fazlası kaydırılır
// (PO, 21 Aralık).

export interface ArsivOgesi {
  anahtar: string;
  /** "Aralık 2026" ya da "Sprint 5" */
  ad: string;
  /** Sprintte tarih aralığı. */
  alt?: string;
  href: string;
  guncel: boolean;
  secili: boolean;
}

export function ArsivPenceresi({
  altBaslik,
  ogeler,
}: {
  /** "Geçmiş aylık raporlar" */
  altBaslik: string;
  ogeler: readonly ArsivOgesi[];
}) {
  const [acik, setAcik] = useState(false);
  const pencere = useRef<HTMLDialogElement>(null);
  const baslikId = useId();

  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    else if (!acik && d.open) d.close();
  }, [acik]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        aria-haspopup="dialog"
        className={IKINCIL_DUGME}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 7h16M5 7v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7M9 4h6l1 3H8zM10 12h4" />
        </svg>
        Rapor arşivi
      </button>

      <dialog
        ref={pencere}
        aria-labelledby={baslikId}
        onClose={() => setAcik(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setAcik(false);
        }}
        className="fixed inset-0 m-auto h-fit w-full max-w-xl border border-border bg-card p-0 text-foreground shadow-md backdrop:bg-siyah/50"
      >
        {acik && (
          <div className="flex flex-col">
            <div className="flex h-17 shrink-0 items-center gap-4 border-b border-border px-5">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <h2
                  id={baslikId}
                  className="font-heading text-heading-sm text-foreground"
                >
                  Rapor arşivi
                </h2>
                <span className="text-body-sm text-muted-foreground">
                  {altBaslik}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAcik(false)}
                aria-label="Arşivi kapat"
                className="inline-flex size-10 items-center justify-center border border-border bg-card text-foreground hover:bg-muted"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            {ogeler.length === 0 ? (
              <p className="px-5 py-10 text-center text-body-md text-muted-foreground">
                Arşivde rapor yok.
              </p>
            ) : (
              // Altı satır (6 × h-14 + py-3 = max-h-90) görünür; yedincisi kaydırılır.
              <ul
                aria-label="Raporlar"
                className="max-h-90 overflow-y-auto overscroll-contain px-5 py-3"
              >
                {ogeler.map((o) => (
                  // Üzerine gelince ekip karşılaştırmasındaki satırlar gibi:
                  // solda çizgi, içerik hafifçe sağa kayar.
                  <li key={o.anahtar} className={SATIR}>
                    <Link
                      href={o.href}
                      onClick={() => setAcik(false)}
                      aria-current={o.secili ? "page" : undefined}
                      aria-label={`${o.ad} raporunu aç`}
                      className={`${ILK_HUCRE} flex h-14 items-center gap-3 border-b border-border px-3 ${
                        o.secili ? "bg-muted" : ""
                      }`}
                    >
                      <span
                        className={`flex min-w-0 flex-1 flex-col gap-0.5 ${ILK_HUCRE_ICERIK}`}
                      >
                        <b className="font-heading text-body-md font-bold text-foreground">
                          {o.ad}
                        </b>
                        {o.alt && (
                          <span className="text-body-sm text-muted-foreground">
                            {o.alt}
                          </span>
                        )}
                      </span>
                      {o.guncel && (
                        <span className="shrink-0 text-body-sm font-bold text-kehribar-yazi">
                          Güncel
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
