import Image from "next/image";

import { basHarfler } from "./profil";

// tasarim-kurallari-yoksay: avatar ve çevresindeki halka tam yuvarlaktır (DESIGN_RULES §7 izin verir).
const YUVARLAK = "rounded-full";

/**
 * Görünüm: "varsayilan" ayarlar modalındaki (181) gri zeminli avatar;
 * "kabuk" üst bardaki ve hesap penceresindeki avatar (195, tuvaldeki
 * tasarım): kehribar zemin, koyu baş harfler, çerçevesiz.
 */
const GORUNUMLER = {
  varsayilan: {
    foto: "border border-border",
    harf: "border border-border bg-muted font-semibold text-foreground",
  },
  kabuk: {
    foto: "",
    harf: "bg-kehribar font-bold text-kehribar-yazi",
  },
} as const;

const BOYUTLAR = {
  kucuk: { sinif: "size-8 text-body-sm", piksel: 32 },
  /** Üst bar ve hesap penceresi: 32px; harfler en küçük yazı boyunda (12px). */
  kabuk: { sinif: "size-8 text-label", piksel: 32 },
  orta: { sinif: "size-10 text-body-md", piksel: 40 },
  buyuk: { sinif: "size-20 text-heading-md", piksel: 80 },
} as const;

/**
 * Profil fotoğrafı; yoksa ad soyadın baş harfleri (AC-2). Tam yuvarlak
 * (DESIGN_RULES §7: avatar). Fotoğraf imzalı Storage adresinden gelir;
 * zaten 512 piksele küçültüldüğü için Next'in görsel iyileştirmesinden
 * geçirilmez.
 */
export function Avatar({
  ad,
  soyad,
  fotografAdresi,
  boyut = "kucuk",
  gorunum = "varsayilan",
}: {
  ad: string;
  soyad: string;
  fotografAdresi: string | null;
  boyut?: keyof typeof BOYUTLAR;
  gorunum?: keyof typeof GORUNUMLER;
}) {
  const { sinif, piksel } = BOYUTLAR[boyut];
  const { foto, harf } = GORUNUMLER[gorunum];
  if (fotografAdresi) {
    return (
      <Image
        src={fotografAdresi}
        alt=""
        width={piksel}
        height={piksel}
        unoptimized
        className={`${sinif} shrink-0 ${YUVARLAK} ${foto} object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${sinif} inline-flex shrink-0 items-center justify-center ${YUVARLAK} ${harf} font-heading`}
    >
      {basHarfler(ad, soyad)}
    </span>
  );
}

/**
 * Üst bardaki avatar: çevresinde kehribar, parçalı bir halka (195 · 2).
 * Halka yavaşça döner; hareketi azaltma tercihinde durur (motion-safe).
 * Fotoğraf yoksa baş harfler aynı halkayla görünür. Hesap penceresi açıkken
 * tuvaldeki tasarım: halka düz ve durur; avatarla arasında 2px zemin, 2px
 * kehribar (p-1 boşluğun içinde 2px kenarlık). Kehribar iki modda aynıdır.
 */
export function HalkaliAvatar({
  ad,
  soyad,
  fotografAdresi,
  acik,
}: {
  ad: string;
  soyad: string;
  fotografAdresi: string | null;
  acik: boolean;
}) {
  return (
    <span className="relative inline-flex shrink-0 p-1">
      <span
        aria-hidden="true"
        data-halka={acik ? "acik" : "kapali"}
        className={`pointer-events-none absolute inset-0 ${YUVARLAK} border-2 border-kehribar ${
          acik ? "border-solid" : "border-dashed motion-safe:animate-halka"
        }`}
      />
      <Avatar
        ad={ad}
        soyad={soyad}
        fotografAdresi={fotografAdresi}
        boyut="kabuk"
        gorunum="kabuk"
      />
    </span>
  );
}
