"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { DUGME_BIRINCIL } from "@/components/gorunum";

import { IKINCIL_DUGME } from "./dugmeler";

// PDF indir → önizleme penceresi (tuvaldeki "PDF önizleme"; aylık ve sprint
// raporu aynı pencereyi kullanır). Kâğıt boyutu A4 ya da A3 seçilir; sayfalar
// kâğıt oranında gösterilir. "… olarak indir" tarayıcının yazdırma
// penceresini seçilen kâğıt boyutuyla açar (PDF olarak kaydet); kâğıda
// önizlemedeki sayfalar aynen çıkar (globals.css · data-yazdirma-raporu).

export type KagitBoyutu = "A4" | "A3";

const OLCU: Record<KagitBoyutu, string> = {
  A4: "210 × 297 mm",
  A3: "297 × 420 mm",
};

export function PdfPenceresi({
  altBaslik,
  sayfaSayisi,
  sayfalar,
}: {
  /** "Aylık rapor · Aralık 2026" */
  altBaslik: string;
  sayfaSayisi: (boyut: KagitBoyutu) => number;
  /** Seçilen boyuttaki sayfalar; önizlemede ve kâğıtta aynı çizilir. */
  sayfalar: (boyut: KagitBoyutu) => ReactNode;
}) {
  const [acik, setAcik] = useState(false);
  const [boyut, setBoyut] = useState<KagitBoyutu>("A4");
  const pencere = useRef<HTMLDialogElement>(null);
  const baslikId = useId();

  useEffect(() => {
    const d = pencere.current;
    if (!d) return;
    if (acik && !d.open) d.showModal();
    else if (!acik && d.open) d.close();
    if (!acik) return;
    // Kâğıt beyazdır: önizleme açıkken gündüz renkleri (yazdırmada da).
    const kok = document.documentElement;
    const mod = kok.dataset.mode;
    kok.dataset.mode = "gunduz";
    return () => {
      if (mod !== undefined) kok.dataset.mode = mod;
      else delete kok.dataset.mode;
    };
  }, [acik]);

  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        aria-haspopup="dialog"
        className={DUGME_BIRINCIL}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
        </svg>
        PDF indir
      </button>

      <dialog
        ref={pencere}
        aria-labelledby={baslikId}
        onClose={() => setAcik(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setAcik(false);
        }}
        className="fixed inset-0 m-auto h-full max-h-240 w-full max-w-4xl border border-border bg-card p-0 text-foreground shadow-md backdrop:bg-siyah/50"
      >
        {acik && (
          <div className="flex h-full flex-col">
            <div className="flex h-17 shrink-0 items-center gap-4 border-b border-border px-5">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <h2
                  id={baslikId}
                  className="font-heading text-heading-sm text-foreground"
                >
                  PDF önizleme
                </h2>
                <span className="text-body-sm text-muted-foreground">
                  {altBaslik}
                </span>
              </div>
              <div
                role="group"
                aria-label="Kâğıt boyutu"
                className="flex shrink-0 gap-4"
              >
                {(["A4", "A3"] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    aria-pressed={boyut === b}
                    onClick={() => setBoyut(b)}
                    className={`border-b-2 pt-1 pb-1.5 font-heading text-label font-bold transition-colors duration-200 motion-reduce:transition-none ${
                      boyut === b
                        ? "border-kehribar text-foreground"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {b} · {OLCU[b].replace(" mm", "")}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAcik(false)}
                aria-label="Önizlemeyi kapat"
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

            <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-muted">
              <div className="flex flex-col items-center gap-5 py-6">
                {sayfalar(boyut)}
              </div>
            </div>

            <div className="flex h-17 shrink-0 items-center gap-3 border-t border-border px-5">
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="font-heading text-body-sm font-bold text-foreground">
                  {boyut} · {OLCU[boyut]}
                </span>
                <span className="text-body-sm text-muted-foreground">
                  {sayfaSayisi(boyut)} sayfa · dikey
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAcik(false)}
                className={IKINCIL_DUGME}
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className={DUGME_BIRINCIL}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
                </svg>
                {boyut} olarak indir
              </button>
            </div>
          </div>
        )}
      </dialog>

      {/* Kâğıda yalnız bu sayfalar çıkar (globals.css · data-yazdirma-raporu). */}
      {acik &&
        createPortal(
          <div
            data-yazdirma-raporu=""
            data-boyut={boyut}
            className="hidden print:block"
          >
            <style>{`@page { size: ${boyut} portrait; margin: 0; }`}</style>
            {sayfalar(boyut)}
          </div>,
          document.body,
        )}
    </>
  );
}
