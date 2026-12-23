"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { ACILIR_SECIM_LISTESI } from "./AcilirSecim";
import { Ikon } from "./Ikon";

/**
 * Filtre çubuğu: üst satır her zaman görünür (ör. dönem kısayolları ve kritik
 * filtresi); ayrıntılı filtreler "Filtrele" düğmesinin altında açılan küçük
 * bir listede (açılır menü) durur (deneme/ui-ux; React Bits "GlideSelect"
 * görünümü). Liste düğmenin köşesinden büyüyerek açılır; dışarı tıklayınca ya
 * da Esc ile kapanır. Kapalıyken içindeki alanlar `inert` olur, form yine
 * sayfada kalır. Her zaman kapalı başlar; etkin ayrıntılı filtre varsa
 * düğmede sayısı görünür.
 */
export function AcilirFiltre({
  sol,
  sag,
  etkinSayisi,
  children,
}: {
  /** Üst satırın solu (her zaman görünür). */
  sol: ReactNode;
  /** Üst satırın sağı, "Filtrele" düğmesinin yanında. */
  sag?: ReactNode;
  /** Etkin ayrıntılı filtre sayısı; 0 ise rozet yok. */
  etkinSayisi: number;
  /** Ayrıntılı filtreler. */
  children: ReactNode;
}) {
  const kimlik = useId();
  const [acik, setAcik] = useState(false);
  const kokRef = useRef<HTMLDivElement | null>(null);
  const dugmeRef = useRef<HTMLButtonElement | null>(null);

  // Dışarı tıklayınca ya da Esc'e basınca kapanır.
  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => {
      const hedef = e.target as Element;
      // İçindeki açılır seçimin listesi body'de durur; ona tıklamak dışarı sayılmaz.
      if (hedef.closest?.(`[${ACILIR_SECIM_LISTESI}]`)) return;
      if (kokRef.current && !kokRef.current.contains(hedef)) {
        setAcik(false);
      }
    };
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAcik(false);
        dugmeRef.current?.focus();
      }
    };
    // Filtre gönderilince (Göster) kapanır: form listenin içinde de olabilir,
    // listeyi sarıyor da olabilir.
    const gonderim = (e: SubmitEvent) => {
      const form = e.target as Node;
      const kok = kokRef.current;
      if (kok && (kok.contains(form) || form.contains(kok))) setAcik(false);
    };
    document.addEventListener("pointerdown", disari, true);
    document.addEventListener("keydown", tus);
    document.addEventListener("submit", gonderim, true);
    return () => {
      document.removeEventListener("pointerdown", disari, true);
      document.removeEventListener("keydown", tus);
      document.removeEventListener("submit", gonderim, true);
    };
  }, [acik]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {sol}
      {/* Sol boşken de düğme sağda kalır (ms-auto). */}
      <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
        <div ref={kokRef} className="relative">
          <button
            ref={dugmeRef}
            type="button"
            aria-expanded={acik}
            aria-controls={kimlik}
            onClick={() => setAcik((a) => !a)}
            className={`inline-flex h-9 items-center gap-2 ps-3 pe-4 text-body-md font-medium transition-colors duration-200 ease-out motion-reduce:transition-none ${
              acik
                ? "bg-secili text-secili-yazi"
                : "border border-border bg-card text-foreground hover:bg-muted"
            }`}
          >
            <Ikon ad="ayar" />
            Filtrele
            {etkinSayisi > 0 ? (
              <span className="inline-flex size-5 items-center justify-center bg-primary text-label text-primary-foreground tabular-nums">
                {etkinSayisi}
                <span className="sr-only"> etkin filtre</span>
              </span>
            ) : null}
            <span
              className={`transition-transform duration-200 ease-out motion-reduce:transition-none ${
                acik ? "rotate-180" : ""
              }`}
            >
              <Ikon ad="asagi" className="size-3.5" />
            </span>
          </button>

          {/* Açılır liste: düğmenin sağ alt köşesinden büyüyerek açılır. */}
          <div
            id={kimlik}
            inert={!acik}
            data-acik={acik}
            className={`absolute end-0 top-full z-30 mt-2 flex max-h-128 w-80 max-w-dvw origin-top-right flex-col overflow-y-auto rounded-md border border-border bg-card p-2 shadow-lg transition-[opacity,scale,visibility] ease-out motion-reduce:transition-none ${
              acik
                ? "visible scale-100 opacity-100 duration-200"
                : "invisible scale-95 opacity-0 duration-150"
            }`}
          >
            {children}
          </div>
        </div>
        {sag}
      </div>
    </div>
  );
}
