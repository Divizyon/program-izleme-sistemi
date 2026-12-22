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
//
// Görünüm tuvaldeki tasarımdan ("Program İzleme navigasyonu", Sayfa ve
// SayfaKoyu): 224px genişlik, 6px iç boşluk, kabuk zemini ve çizgisi, 12px
// köşe; seçenekler 36px, 10px yan boşluk, 8px köşe, üzerine gelince kabuk
// üzerine zemini. Simgeler dolu ve iki renkli (koyu + kehribar), 20px.

const SECENEK =
  "flex h-9 w-full items-center gap-2.5 rounded-kabuk-oge px-2.5 text-left font-sans text-body-md font-medium text-foreground transition-colors duration-200 hover:bg-kabuk-uzerine focus-visible:bg-kabuk-uzerine motion-reduce:transition-none";

/** Seçeneklerin yanındaki iki renkli simge (20px); çizimler tasarımdan. */
function SecenekIkonu({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0">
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
        data-tur="hesap"
        aria-expanded={acik}
        aria-controls={kimlik}
        aria-label={`${ad || "Profil"}, ${profil.rolEtiketi}: hesap penceresi`}
        onClick={() => setAcik((a) => !a)}
        className="flex min-w-0 items-center gap-3 text-left"
      >
        {dugme(acik)}
      </button>

      <div
        id={kimlik}
        inert={!acik}
        data-acik={acik}
        className={`absolute end-0 top-full z-30 mt-2 flex w-56 max-w-dvw origin-top-right flex-col rounded-kabuk border border-kabuk-cizgi bg-kabuk p-1.5 text-foreground shadow-kabuk transition-[opacity,scale,visibility] ease-out motion-reduce:transition-none ${
          acik
            ? "visible scale-100 opacity-100 duration-200"
            : "invisible scale-95 opacity-0 duration-150"
        }`}
      >
        <div className="flex items-center gap-2.5 px-2 pt-2 pb-2.5">
          <Avatar
            ad={profil.ad}
            soyad={profil.soyad}
            fotografAdresi={profil.fotografAdresi}
            boyut="kabuk"
            gorunum="kabuk"
          />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate font-heading text-body-md font-semibold text-foreground">
              {ad}
            </span>
            <span className="truncate text-label font-medium text-muted-foreground">
              {profil.eposta}
            </span>
          </div>
        </div>
        {/* Ayırıcı kenardan kenara: pencerenin 6px iç boşluğunu taşar. */}
        <hr className="-mx-1.5 mb-1.5 border-kabuk-cizgi" />
        <ul className="flex flex-col">
          <li>
            {/* Profil: ayarlar modalının Hesap bölümü (fotoğraf, ad soyad).
                Görevde ayrı bir hedef yazmıyor; PR'da soruldu. */}
            <button type="button" className={SECENEK} onClick={ayarlaraGec}>
              <SecenekIkonu>
                <circle cx="12" cy="8" r="4" className="fill-kehribar" />
                <path
                  d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"
                  fill="currentColor"
                />
              </SecenekIkonu>
              Profil
            </button>
          </li>
          <li>
            <button type="button" className={SECENEK} onClick={ayarlaraGec}>
              <SecenekIkonu>
                <path
                  d="M4 6h16M4 12h16M4 18h16"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity=".35"
                />
                <circle cx="9" cy="6" r="2.6" fill="currentColor" />
                <circle cx="15" cy="12" r="2.6" className="fill-kehribar" />
                <circle cx="8" cy="18" r="2.6" fill="currentColor" />
              </SecenekIkonu>
              Ayarlar
            </button>
          </li>
          <li>
            <form action={cikis} onSubmit={() => setAcik(false)}>
              <button type="submit" className={SECENEK}>
                <SecenekIkonu>
                  <path
                    d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 1 4 18.5z"
                    fill="currentColor"
                  />
                  <path
                    d="M13 12h8M17.5 8l4 4-4 4"
                    fill="none"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="stroke-kehribar"
                  />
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
