import type { Gun } from "./devam";
import {
  filtreyiDegistir,
  ORTAK_FILTRE_VARSAYILAN,
  type OrtakFiltre,
  type TarihFiltresi,
} from "./ortak-filtre";
import { formatGun } from "./tarih";

// Tarih aralığı seçici · T-36.1 (US-36, AC-36.1, AC-36.2, AC-36.3)
//
// Seçimin kendisi ortak filtrede tutulur (lib/ortak-filtre.ts,
// ?baslangic=…&bitis=…); burada seçicinin kuralları var:
//   - Tarihler yalnızca sayıyla gösterilir: GG.AA.YYYY (formatGun).
//   - Program başlangıcından önce ve bitişinden sonra gün seçilemez; bitiş
//     başlangıçtan önce seçilemez.
//   - Oranlar seçili aralığın program günleriyle hesaplanır
//     (programGunleriniSuz, lib/ortak-filtre.ts).
// Kuralın yazılı hali docs/kurallar/tarih-araligi.md'de.

/** Programın ilk ve son günü. */
export interface ProgramSiniri {
  ilk: Gun;
  son: Gun;
}

/** Program günlerinin en erken ve en geç günü; gün yoksa null. */
export function programSiniri(gunler: readonly Gun[]): ProgramSiniri | null {
  if (gunler.length === 0) return null;
  let ilk = gunler[0];
  let son = gunler[0];
  for (const g of gunler) {
    if (g < ilk) ilk = g;
    if (g > son) son = g;
  }
  return { ilk, son };
}

/** Aralığın iki ucu da program içinde mi? Tüm Program her zaman geçerli. */
export function aralikProgramIcindeMi(
  tarih: TarihFiltresi,
  sinir: ProgramSiniri,
): boolean {
  if (tarih.tur === "tum-program") return true;
  return sinir.ilk <= tarih.baslangic && tarih.bitis <= sinir.son;
}

/**
 * Adresten program dışına taşan bir aralık gelirse (seçici buna izin vermez,
 * adres elle yazılmış olabilir) tarih filtresi Tüm Program'a düşer; ortak
 * filtrenin "geçersiz değer varsayılana düşer" kuralıyla aynı. Program
 * sınırı bilinmiyorsa (veri yok) filtre olduğu gibi kalır.
 */
export function tarihiProgramaSinirla<A extends string>(
  filtre: OrtakFiltre<A>,
  sinir: ProgramSiniri | null,
): OrtakFiltre<A> {
  if (sinir === null || aralikProgramIcindeMi(filtre.tarih, sinir)) {
    return filtre;
  }
  return filtreyiDegistir(filtre, { tarih: ORTAK_FILTRE_VARSAYILAN.tarih });
}

export interface GunSiniri {
  min?: Gun;
  max?: Gun;
}

/**
 * Seçicideki iki alanın seçilebilir günleri. Başlangıç: program başlangıcı ile
 * (seçiliyse) bitiş arası. Bitiş: (seçiliyse) başlangıç ile program bitişi
 * arası. Boş metin "seçilmedi" demektir.
 */
export function seciciSinirlari(
  sinir: ProgramSiniri | null,
  baslangic: Gun | "",
  bitis: Gun | "",
): { baslangic: GunSiniri; bitis: GunSiniri } {
  return {
    baslangic: { min: sinir?.ilk, max: bitis || sinir?.son },
    bitis: { min: baslangic || sinir?.ilk, max: sinir?.son },
  };
}

/** Seçili aralığın metni: "Tüm Program" ya da "01.12.2026 – 07.12.2026". */
export function aralikMetni(tarih: TarihFiltresi): string {
  if (tarih.tur === "tum-program") return "Tüm Program";
  return `${formatGun(tarih.baslangic)} – ${formatGun(tarih.bitis)}`;
}
