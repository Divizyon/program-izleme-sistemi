"use client";

import { useCallback, useEffect, useState } from "react";

import { HalkaliAvatar } from "./Avatar";
import { AyarlarModali } from "./AyarlarModali";
import { HesapPenceresi } from "./HesapPenceresi";
import { tamAd } from "./profil";
import { TanitimTuru } from "./TanitimTuru";
import { ADIMLAR, turGoruldu, turuGorulduYap } from "./tur";
import type { Profil } from "./veri";

/** Menü ve üst bar yerleşsin diye turdan önceki bekleme. */
const TUR_BEKLEMESI = 900;

/**
 * Sağ üstteki profil alanı: solda ad soyad, sağda halkalı fotoğraf (yoksa
 * baş harfler); tuvaldeki tasarım (195 · 2). Rol görünmez, düğmenin
 * ekran okuyucu adında kalır. Tıklanınca altında küçük hesap penceresi
 * açılır (195 · 3); pencerenin "Ayarlar" seçeneği ayarlar
 * modalını (181) açar. Tanıtım turu (207) da buradan açılır: her girişte bir
 * kez kendiliğinden, sonra Ayarlar › Yardım'dan.
 */
export function ProfilDugmesi({
  profil,
  cikis,
}: {
  profil: Profil;
  cikis: () => Promise<void>;
}) {
  const [ayarlarAcik, setAyarlarAcik] = useState(false);
  const [turAcik, setTurAcik] = useState(false);
  const turuKapat = useCallback(() => setTurAcik(false), []);
  const ad = tamAd(profil.ad, profil.soyad);

  useEffect(() => {
    if (turGoruldu()) return;
    const bekle = window.setTimeout(() => {
      // Kişi bu arada bir pencere açtıysa üstüne binmez; sonraki açılışta gelir.
      if (document.querySelector("dialog[open]")) return;
      // Açılınca görülmüş sayılır: kapatmadan sayfa yenilenirse tekrar gelmez.
      turuGorulduYap();
      setTurAcik(true);
    }, TUR_BEKLEMESI);
    return () => window.clearTimeout(bekle);
  }, []);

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
        turuBaslat={() => {
          setAyarlarAcik(false);
          setTurAcik(true);
        }}
      />
      {turAcik && <TanitimTuru adimlar={ADIMLAR} kapat={turuKapat} />}
    </>
  );
}
