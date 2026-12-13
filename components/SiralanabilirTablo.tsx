"use client";

import { Fragment, type ReactNode } from "react";

import {
  DEVAM_SIRALAMA_ALANI,
  devamaGoreSirala,
  type DevamSiralamaDegeri,
} from "@/lib/devam-siralamasi";
import type { OrtakFiltre } from "@/lib/ortak-filtre";

import { useGuncelFiltre } from "./useGuncelFiltre";

/** Tablonun bir satırı: sunucuda çizilmiş <tr> ve sıralama değeri. */
export interface SiralanabilirSatir {
  /** Satırın kalıcı anahtarı (ör. katılımcı ya da ekip kimliği). */
  anahtar: string;
  devam: DevamSiralamaDegeri;
  satir: ReactNode;
}

/**
 * Sıralaması tarayıcıda yapılan tablo (T-0.16). Satırlar sunucuda çizilip
 * gelir (filtreden geçmiş, görünen satırlar; erişim kaydı onlar için zaten
 * yazılmıştır). Sıralama başlığına (SiralamaBasligi) basılınca sunucuya
 * gidilmez: güncel sıralama adresten okunur ve satırlar
 * lib/devam-siralamasi.ts'teki saf fonksiyonla yeniden dizilir. Tabloya yeni
 * satır ya da veri gelmez, yalnızca sıra değişir.
 *
 * Satırlar sunucuda ilk sıralamayla gelir; sıralama kararlı olduğu için
 * yeniden dizmek, ekranın kendi sırasından dizmekle aynı sonucu verir.
 */
export function SiralanabilirTablo({
  filtre,
  baslik,
  satirlar,
  className,
}: {
  filtre: OrtakFiltre;
  /** <thead>; sıralanabilir sütunda SiralamaBasligi. */
  baslik: ReactNode;
  satirlar: readonly SiralanabilirSatir[];
  className?: string;
}) {
  const { siralama } = useGuncelFiltre(filtre);
  const sirali =
    siralama?.alan === DEVAM_SIRALAMA_ALANI
      ? devamaGoreSirala(satirlar, siralama.yon, (s) => s.devam)
      : satirlar;
  return (
    <table className={className}>
      {baslik}
      <tbody>
        {sirali.map((s) => (
          <Fragment key={s.anahtar}>{s.satir}</Fragment>
        ))}
      </tbody>
    </table>
  );
}
