"use client";

import { useState } from "react";

import { HalkaliAvatar } from "./Avatar";
import { AyarlarModali } from "./AyarlarModali";
import { HesapPenceresi } from "./HesapPenceresi";
import { tamAd } from "./profil";
import type { Profil } from "./veri";

/**
 * Sağ üstteki profil alanı: solda ad soyad, sağda halkalı fotoğraf (yoksa
 * baş harfler); tuvaldeki tasarım (195 · 2). Rol görünmez, düğmenin
 * ekran okuyucu adında kalır. Tıklanınca altında küçük hesap penceresi
 * açılır (195 · 3); pencerenin "Profil" ve "Ayarlar" seçenekleri ayarlar
 * modalını (181) açar.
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
            <span className="hidden truncate font-heading text-body-md font-semibold whitespace-nowrap text-foreground sm:inline">
              {ad}
            </span>
            <HalkaliAvatar
              ad={profil.ad}
              soyad={profil.soyad}
              fotografAdresi={profil.fotografAdresi}
              acik={acik}
            />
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
