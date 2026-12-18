"use client";

import { useState } from "react";

import { HalkaliAvatar } from "./Avatar";
import { AyarlarModali } from "./AyarlarModali";
import { HesapPenceresi } from "./HesapPenceresi";
import { tamAd } from "./profil";
import type { Profil } from "./veri";

/**
 * Sağ üstteki profil alanı: halkalı fotoğraf (yoksa baş harfler), yanında
 * ad soyad ve rol (181 · AC-1, AC-2; 195 · 2). Tıklanınca altında küçük
 * hesap penceresi açılır (195 · 3); pencerenin "Profil" ve "Ayarlar"
 * seçenekleri ayarlar modalını (181) açar.
 */
export function ProfilDugmesi({
  profil,
  cikis,
}: {
  profil: Profil;
  cikis: () => Promise<void>;
}) {
  const [ayarlarAcik, setAyarlarAcik] = useState(false);
  const ad = tamAd(profil.ad, profil.soyad);
  return (
    <>
      <HesapPenceresi
        profil={profil}
        cikis={cikis}
        ayarlariAc={() => setAyarlarAcik(true)}
        dugme={(acik) => (
          <>
            <HalkaliAvatar
              ad={profil.ad}
              soyad={profil.soyad}
              fotografAdresi={profil.fotografAdresi}
              acik={acik}
            />
            <span className="hidden min-w-0 flex-col leading-tight sm:flex">
              <span className="truncate text-body-sm font-medium text-foreground">
                {ad}
              </span>
              <span className="truncate text-body-sm text-muted-foreground">
                {profil.rolEtiketi}
              </span>
            </span>
          </>
        )}
      />
      <AyarlarModali
        profil={profil}
        acik={ayarlarAcik}
        kapat={() => setAyarlarAcik(false)}
      />
    </>
  );
}
