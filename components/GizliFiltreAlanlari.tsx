"use client";

import {
  filtreyiDegistir,
  ORTAK_FILTRE_VARSAYILAN,
  ortakFiltreSorgusu,
  type OrtakFiltre,
} from "@/lib/ortak-filtre";

import { useGuncelFiltre } from "./useGuncelFiltre";

/**
 * Formda olmayan ortak filtreler (devam, sıralama) form gönderilince
 * kaybolmasın diye gizli alan olarak taşınır; ekip ve tarih formun içindedir.
 * Sıralama tarayıcıda değiştiyse güncel hâli taşınır (T-0.16).
 */
export function GizliFiltreAlanlari({ filtre }: { filtre: OrtakFiltre }) {
  const guncel = useGuncelFiltre(filtre);
  const alanlar = [
    ...new URLSearchParams(
      ortakFiltreSorgusu(
        filtreyiDegistir(guncel, {
          ekipler: [],
          tarih: ORTAK_FILTRE_VARSAYILAN.tarih,
        }),
      ),
    ),
  ];
  return alanlar.map(([ad, deger], i) => (
    <input key={`${ad}-${i}`} type="hidden" name={ad} value={deger} />
  ));
}
