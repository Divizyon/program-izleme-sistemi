"use client";

import { useState } from "react";

import { Avatar } from "./Avatar";
import { AyarlarModali } from "./AyarlarModali";
import { tamAd } from "./profil";
import type { Profil } from "./veri";

/**
 * Sağ üstteki profil alanı: fotoğraf (yoksa baş harfler), yanında ad soyad,
 * altında rol (AC-1, AC-2). Tıklanınca ayarlar modalı açılır (AC-3).
 */
export function ProfilDugmesi({ profil }: { profil: Profil }) {
  const [acik, setAcik] = useState(false);
  const ad = tamAd(profil.ad, profil.soyad);
  return (
    <>
      <button
        type="button"
        onClick={() => setAcik(true)}
        aria-haspopup="dialog"
        aria-expanded={acik}
        aria-label={`${ad || "Profil"}, ${profil.rolEtiketi}: ayarları aç`}
        className="flex h-10 min-w-0 items-center gap-2 px-2 text-left transition-colors duration-200 hover:bg-muted motion-reduce:transition-none"
      >
        <Avatar
          ad={profil.ad}
          soyad={profil.soyad}
          fotografAdresi={profil.fotografAdresi}
        />
        <span className="hidden min-w-0 flex-col leading-tight sm:flex">
          <span className="truncate text-body-sm font-medium text-foreground">
            {ad}
          </span>
          <span className="truncate text-body-sm text-muted-foreground">
            {profil.rolEtiketi}
          </span>
        </span>
      </button>
      <AyarlarModali profil={profil} acik={acik} kapat={() => setAcik(false)} />
    </>
  );
}
