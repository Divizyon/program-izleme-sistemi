"use client";

import { useSearchParams } from "next/navigation";

import { SIRALAMA_ALANLARI } from "@/lib/devam-siralamasi";
import { sorgudakiSiralama, type OrtakFiltre } from "@/lib/ortak-filtre";

/**
 * Sunucunun çözdüğü filtre, sıralaması tarayıcıdaki güncel adresten (T-0.16).
 *
 * Sıralama başlığına basılınca sunucuya gidilmez; adres
 * window.history.replaceState ile güncellenir ve Next bunu useSearchParams'a
 * yansıtır. Sıralamayı taşıyan bütün istemci bileşenleri (başlık, tablo,
 * filtre bağlantıları, formun gizli alanları) bu kancayı kullanır; böylece
 * sıralamadan sonra başka bir filtreye geçince sıralama kaybolmaz. İlk
 * render'da adres sunucununkiyle aynı olduğu için sonuç da aynıdır.
 */
export function useGuncelFiltre(filtre: OrtakFiltre): OrtakFiltre {
  const sorgu = useSearchParams();
  return { ...filtre, siralama: sorgudakiSiralama(sorgu, SIRALAMA_ALANLARI) };
}
