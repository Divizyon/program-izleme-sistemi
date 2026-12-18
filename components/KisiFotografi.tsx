import Image from "next/image";

import { basHarfler } from "@/lib/avatar";

// tasarim-kurallari-yoksay: kişi fotoğrafı tam yuvarlaktır (DESIGN_RULES §7 avatar).
const YUVARLAK = "rounded-full";

/**
 * Kişi fotoğrafı; yoksa ad soyadın baş harfleri (196). Fotoğraf imzalı
 * Storage adresinden gelir, 512 piksele küçültülmüş olduğu için Next'in görsel
 * iyileştirmesinden geçirilmez. `sinif` boyut ve çerçeveyi verir (ör.
 * "size-9 border-2 border-border"). Süs görselidir; ad yanında yazar.
 */
export function KisiFotografi({
  ad,
  fotografAdresi,
  piksel,
  sinif,
}: {
  ad: string;
  fotografAdresi: string | null;
  /** Görselin istenen kenar uzunluğu (px); çerçeve boyutu `sinif`tendir. */
  piksel: number;
  sinif: string;
}) {
  if (fotografAdresi) {
    return (
      <Image
        src={fotografAdresi}
        alt=""
        width={piksel}
        height={piksel}
        unoptimized
        className={`${sinif} shrink-0 ${YUVARLAK} object-cover`}
      />
    );
  }
  const [ilk, ...gerisi] = ad.trim().split(/\s+/);
  return (
    <span
      aria-hidden="true"
      className={`${sinif} inline-flex shrink-0 items-center justify-center ${YUVARLAK} bg-muted font-heading text-label font-semibold text-foreground`}
    >
      {basHarfler(ilk ?? "", gerisi.at(-1) ?? "")}
    </span>
  );
}
