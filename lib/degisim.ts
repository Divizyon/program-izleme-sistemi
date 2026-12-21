// Ortak haftalık değişim kuralı · T-31.0
//
// US-31, 33 ve 34 haftalık değişimi buradan hesaplar;
// kuralın yazılı hali docs/kurallar/haftalik-degisim.md'de.
//
// Değişim = mevcut hafta oranı − önceki hafta oranı (puan)
// Oranlar ortak devam kuralından gelir (0–100 arası ya da null).
// İki orandan biri yoksa değişim de yoktur ve "—" gösterilir.
// "Mevcut hafta" son biten haftadır (Tech Lead kararı, 8 Aralık 2026): devam
// eden hafta hesaba girmez; hafta başında az etkinlikle oran yanıltıcı olur.

import { gunEkle, haftaAraligi, type Gun } from "./devam";

export interface HaftaAraligi {
  baslangic: Gun;
  bitis: Gun;
}

/**
 * Değişimin karşılaştırdığı iki hafta: son biten hafta (bugünün haftasından
 * önceki Pazartesi–Pazar) ve ondan önceki hafta. Türkiye saati.
 */
export function karsilastirilanHaftalar(bugun: Gun): {
  mevcut: HaftaAraligi;
  onceki: HaftaAraligi;
} {
  const buHafta = haftaAraligi(bugun).baslangic;
  return {
    mevcut: { baslangic: gunEkle(buHafta, -7), bitis: gunEkle(buHafta, -1) },
    onceki: { baslangic: gunEkle(buHafta, -14), bitis: gunEkle(buHafta, -8) },
  };
}

export type DegisimYonu = "artis" | "dusus" | "degismedi";

export interface DegisimSonucu {
  /** Puan farkı, bir ondalığa yuvarlanmış. */
  puan: number;
  yon: DegisimYonu;
}

/** Oranı ekranda gösterildiği gibi bir ondalığa yuvarlar. */
function yuvarla(deger: number): number {
  return Math.round(deger * 10) / 10;
}

/**
 * Haftalık değişim. Fark, ekranda görünen (bir ondalığa yuvarlanmış)
 * oranlar üzerinden hesaplanır; böylece gösterilen sayılarla tutarlı olur.
 * Mevcut ya da önceki hafta oranı yoksa null döner.
 */
export function haftalikDegisim(
  mevcutOran: number | null,
  oncekiOran: number | null,
): DegisimSonucu | null {
  if (mevcutOran === null || oncekiOran === null) return null;

  const puan = yuvarla(yuvarla(mevcutOran) - yuvarla(oncekiOran));
  if (puan > 0) return { puan, yon: "artis" };
  if (puan < 0) return { puan, yon: "dusus" };
  return { puan: 0, yon: "degismedi" };
}

/**
 * Metnin yanındaki ikon; her yönün şekli farklı, renk tek başına anlam
 * taşımaz (durum etiketleriyle aynı ilke, AC-26.4).
 */
export const YON_IKONLARI: Record<DegisimYonu, string> = {
  artis: "▲",
  dusus: "▼",
  degismedi: "■",
};

const YON_METNI: Record<DegisimYonu, string> = {
  artis: "artış",
  dusus: "düşüş",
  degismedi: "değişmedi",
};

/**
 * Ekrandaki metin: "−6 puan, düşüş", "+2,5 puan, artış", "0 puan, değişmedi".
 * Değişim yoksa "—".
 */
export function formatDegisim(sonuc: DegisimSonucu | null): string {
  if (sonuc === null) return "—";

  const mutlak = Math.abs(sonuc.puan).toLocaleString("tr-TR", {
    maximumFractionDigits: 1,
  });
  const isaret = sonuc.yon === "artis" ? "+" : sonuc.yon === "dusus" ? "−" : "";
  return `${isaret}${mutlak} puan, ${YON_METNI[sonuc.yon]}`;
}
