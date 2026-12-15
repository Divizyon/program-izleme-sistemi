import { formatOran } from "@/lib/devam";
import { haftalikDegisim, type DegisimSonucu } from "@/lib/degisim";
import type { EkipSerisi } from "@/lib/ekip-haftalik-devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";

// Ekip karşılaştırmasının özeti ve ekip sıralaması (saf; grafik ekranı çizer).
//
// "Bu hafta" son biten haftadır: devam eden hafta sayılmaz (haftalık değişim
// kuralı, lib/degisim.ts, T-31.0). Değişim aynı kuraldan gelir.
// "Program boyunca" ortak devam kuralıyla çıkar: haftaların Katıldı toplamı /
// paydalar toplamı (lib/ekip-haftalik-devam.ts'teki haftalık oranın bütün
// haftalara uygulanmışı); verisiz hafta paydaya girmez.

/** Ekranda gösterildiği gibi bir ondalığa yuvarlanmış oran (eşitlik için). */
function yuvarla(oran: number): number {
  return Math.round(oran * 10) / 10;
}

/**
 * Son biten haftanın sırası (0'dan). Devam eden hafta varsa ondan önceki;
 * yoksa (program bitti) son hafta. Hiç biten hafta yoksa null.
 */
export function sonBitenHafta(
  noktalar: readonly HaftaNoktasi[],
): number | null {
  const suren = noktalar.findIndex((n) => n.devamEdiyor);
  const i = suren === -1 ? noktalar.length - 1 : suren - 1;
  return i >= 0 ? i : null;
}

/** Bütün haftaların birlikte oranı: Katıldı toplamı / paydalar toplamı. */
export function programBoyuncaOran(
  noktalar: readonly HaftaNoktasi[],
): number | null {
  let katildi = 0;
  let payda = 0;
  for (const n of noktalar) {
    if (n.oran === null || n.payda === 0) continue;
    katildi += (n.oran / 100) * n.payda;
    payda += n.payda;
  }
  return payda === 0 ? null : (katildi / payda) * 100;
}

export interface SiraSatiri {
  ekip: EkipSerisi;
  /** Ekibin seriler içindeki sırası (renk ve desen için). */
  sira: number;
  /** Son biten haftanın oranı. */
  buHafta: number | null;
  /** Son biten hafta − önceki hafta (puan). */
  degisim: DegisimSonucu | null;
  programBoyunca: number | null;
}

/**
 * Ekip sıralaması: son biten haftanın oranına göre yüksekten düşüğe;
 * eşitlikte program boyunca oranı, sonra ad. Verisi olmayan ekipler sonda.
 */
export function ekipSiralamasi(seriler: readonly EkipSerisi[]): {
  hafta: HaftaNoktasi | null;
  satirlar: SiraSatiri[];
} {
  const i = sonBitenHafta(seriler[0]?.noktalar ?? []);
  const satirlar = seriler.map((ekip, sira) => {
    const buHafta = i === null ? null : (ekip.noktalar[i]?.oran ?? null);
    const onceki =
      i === null || i === 0 ? null : (ekip.noktalar[i - 1]?.oran ?? null);
    return {
      ekip,
      sira,
      buHafta,
      degisim: haftalikDegisim(buHafta, onceki),
      programBoyunca: programBoyuncaOran(ekip.noktalar),
    };
  });
  const deger = (o: number | null) => (o === null ? -1 : yuvarla(o));
  satirlar.sort(
    (a, b) =>
      deger(b.buHafta) - deger(a.buHafta) ||
      deger(b.programBoyunca) - deger(a.programBoyunca) ||
      a.ekip.ad.localeCompare(b.ekip.ad, "tr"),
  );
  return {
    hafta: i === null ? null : (seriler[0]?.noktalar[i] ?? null),
    satirlar,
  };
}

export interface UcDeger {
  oran: number;
  /** Bu orana sahip bütün ekipler (eşitlikte hepsi). */
  ekipler: string[];
}

export interface HaftaOzeti {
  hafta: HaftaNoktasi;
  enYuksek: UcDeger;
  enDusuk: UcDeger;
}

/**
 * Son biten haftada en yüksek ve en düşük devam. Eşitlik ekranda görünen
 * (bir ondalığa yuvarlanmış) orana göre. O hafta verisi olan ekip yoksa null.
 */
export function haftaOzeti(seriler: readonly EkipSerisi[]): HaftaOzeti | null {
  const { hafta, satirlar } = ekipSiralamasi(seriler);
  const verili = satirlar.filter(
    (s): s is SiraSatiri & { buHafta: number } => s.buHafta !== null,
  );
  if (hafta === null || verili.length === 0) return null;
  const uc = (oran: number): UcDeger => ({
    oran,
    ekipler: verili
      .filter((s) => yuvarla(s.buHafta) === yuvarla(oran))
      .map((s) => s.ekip.ad),
  });
  return {
    hafta,
    enYuksek: uc(verili[0].buHafta),
    enDusuk: uc(verili[verili.length - 1].buHafta),
  };
}

/** "A, B ve C" */
function adlar(liste: readonly string[]): string {
  if (liste.length <= 1) return liste.join("");
  return `${liste.slice(0, -1).join(", ")} ve ${liste.at(-1)}`;
}

/** Başlığın altındaki tek cümlelik özet. */
export function ozetCumlesi(ozet: HaftaOzeti): string {
  const { hafta, enYuksek, enDusuk } = ozet;
  if (yuvarla(enYuksek.oran) === yuvarla(enDusuk.oran)) {
    return `${hafta.no}. haftada bütün ekiplerin devamı ${formatOran(enYuksek.oran)}.`;
  }
  return `${hafta.no}. haftada ${formatOran(enYuksek.oran)} ile önde ${adlar(enYuksek.ekipler)}; ${formatOran(enDusuk.oran)} ile geride ${adlar(enDusuk.ekipler)}.`;
}
