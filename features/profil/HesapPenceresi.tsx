"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { Avatar } from "./Avatar";
import { tamAd } from "./profil";
import type { Profil } from "./veri";

// Hesap penceresi · 195 (3). Profil fotoğrafına tıklanınca fotoğrafın altında
// açılan küçük pencere: üstte fotoğraf, ad ve e-posta; ayırıcıdan sonra
// Profil, Ayarlar, Çıkış yap. Dışına tıklayınca, Esc'ye basınca, fotoğrafa
// yeniden tıklayınca ya da bir seçenek seçilince kapanır. Açılır filtreyle
// (components/AcilirFiltre.tsx) aynı yapı: düğme + aria-expanded, kapalıyken
// pencere `inert` ve görünmez.

const SECENEK =
  "flex h-9 w-full items-center gap-3 px-3 text-left text-body-md text-foreground transition-colors duration-200 hover:bg-muted motion-reduce:transition-none";

/** Seçeneklerin yanındaki küçük çizgi ikonlar (16px). */
function SecenekIkonu({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0 text-muted-foreground"
    >
      {children}
    </svg>
  );
}

export function HesapPenceresi({
  profil,
  cikis,
  ayarlariAc,
  dugme,
}: {
  profil: Profil;
  /** Oturumu kapatıp giriş ekranına götüren Server Action. */
  cikis: () => Promise<void>;
  /** Ayarlar modalını (181) açar. */
  ayarlariAc: () => void;
  /** Düğmenin içi (halkalı fotoğraf ve ad); açık durumu alır. */
  dugme: (acik: boolean) => ReactNode;
}) {
  const kimlik = useId();
  const [acik, setAcik] = useState(false);
  const kokRef = useRef<HTMLDivElement | null>(null);
  const dugmeRef = useRef<HTMLButtonElement | null>(null);
  const ad = tamAd(profil.ad, profil.soyad);

  // Dışına tıklayınca ya da Esc'ye basınca kapanır; Esc odağı düğmeye döndürür.
  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => {
      const kok = kokRef.current;
      if (kok && !kok.contains(e.target as Node)) setAcik(false);
    };
    const tus = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAcik(false);
      dugmeRef.current?.focus();
    };
    document.addEventListener("pointerdown", disari, true);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("pointerdown", disari, true);
      document.removeEventListener("keydown", tus);
    };
  }, [acik]);

  function ayarlaraGec() {
    setAcik(false);
    ayarlariAc();
  }

  return (
    <div ref={kokRef} className="relative">
      <button
        ref={dugmeRef}
        type="button"
        aria-expanded={acik}
        aria-controls={kimlik}
        aria-label={`${ad || "Profil"}, ${profil.rolEtiketi}: hesap penceresi`}
        onClick={() => setAcik((a) => !a)}
        className={`flex h-10 min-w-0 items-center gap-2 px-2 text-left transition-colors duration-200 hover:bg-muted motion-reduce:transition-none ${
          acik ? "bg-muted" : ""
        }`}
      >
        {dugme(acik)}
      </button>

      <div
        id={kimlik}
        inert={!acik}
        data-acik={acik}
        className={`absolute end-0 top-full z-30 mt-2 flex w-72 max-w-dvw origin-top-right flex-col rounded-md border border-border bg-card text-foreground shadow-md transition-[opacity,scale,visibility] ease-out motion-reduce:transition-none ${
          acik
            ? "visible scale-100 opacity-100 duration-200"
            : "invisible scale-95 opacity-0 duration-150"
        }`}
      >
        <div className="flex items-center gap-3 p-4">
          <Avatar
            ad={profil.ad}
            soyad={profil.soyad}
            fotografAdresi={profil.fotografAdresi}
            boyut="orta"
          />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-body-md font-medium text-foreground">
              {ad}
            </span>
            <span className="truncate text-body-sm text-muted-foreground">
              {profil.eposta}
            </span>
          </div>
        </div>
        <hr className="border-border" />
        <ul className="flex flex-col gap-1 p-2">
          <li>
            {/* Profil: ayarlar modalının Hesap bölümü (fotoğraf, ad soyad).
                Görevde ayrı bir hedef yazmıyor; PR'da soruldu. */}
            <button type="button" className={SECENEK} onClick={ayarlaraGec}>
              <SecenekIkonu>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21a8 8 0 0 1 16 0" />
              </SecenekIkonu>
              Profil
            </button>
          </li>
          <li>
            <button type="button" className={SECENEK} onClick={ayarlaraGec}>
              <SecenekIkonu>
                <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
                <circle cx="15" cy="7" r="2" />
                <circle cx="9" cy="17" r="2" />
              </SecenekIkonu>
              Ayarlar
            </button>
          </li>
          <li>
            <form action={cikis} onSubmit={() => setAcik(false)}>
              <button type="submit" className={SECENEK}>
                <SecenekIkonu>
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <path d="m16 17 5-5-5-5" />
                  <path d="M21 12H9" />
                </SecenekIkonu>
                Çıkış yap
              </button>
            </form>
          </li>
        </ul>
      </div>
    </div>
  );
}
