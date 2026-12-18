import Image from "next/image";

import { basHarfler } from "./profil";

// tasarim-kurallari-yoksay: avatar tam yuvarlaktır (DESIGN_RULES §7 izin verir).
const YUVARLAK = "rounded-full";

const BOYUTLAR = {
  kucuk: { sinif: "size-8 text-body-sm", piksel: 32 },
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
}: {
  ad: string;
  soyad: string;
  fotografAdresi: string | null;
  boyut?: keyof typeof BOYUTLAR;
}) {
  const { sinif, piksel } = BOYUTLAR[boyut];
  if (fotografAdresi) {
    return (
      <Image
        src={fotografAdresi}
        alt=""
        width={piksel}
        height={piksel}
        unoptimized
        className={`${sinif} shrink-0 ${YUVARLAK} border border-border object-cover`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${sinif} inline-flex shrink-0 items-center justify-center ${YUVARLAK} border border-border bg-muted font-heading font-semibold text-foreground`}
    >
      {basHarfler(ad, soyad)}
    </span>
  );
}
