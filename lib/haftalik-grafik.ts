import { formatOran, type Gun } from "@/lib/devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";

// Haftalık devam grafiklerinin çizim hesabı (saf). Program ortalaması
// (T-30.1, features/haftalik-grafik) ve ekip karşılaştırması (T-32.1,
// features/ekip-haftalik-karsilastirma) aynı eksenleri ve kuralları kullanır.
// X ekseni program haftaları, Y ekseni %0–100. Verisiz hafta nokta almaz ve
// çizgi orada kesilir (boşluk); %0 gibi çizilmez.

export const GRAFIK = {
  genislik: 720,
  yukseklik: 300,
  sol: 48,
  sag: 16,
  ust: 16,
  alt: 40,
} as const;

/** Y ekseni çizgileri. */
export const Y_CIZGILERI = [0, 25, 50, 75, 100] as const;

const gunBicimi = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const yilBicimi = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function tarih(gun: Gun, yilli = false): string {
  const [y, a, g] = gun.split("-").map(Number);
  return (yilli ? yilBicimi : gunBicimi).format(
    new Date(Date.UTC(y, a - 1, g)),
  );
}

/** "7–13 Aralık 2026" ya da "28 Aralık 2026–3 Ocak 2027" gibi tarih aralığı. */
export function aralikMetni(baslangic: Gun, bitis: Gun): string {
  if (baslangic.slice(0, 4) !== bitis.slice(0, 4)) {
    return `${tarih(baslangic, true)}–${tarih(bitis, true)}`;
  }
  if (baslangic.slice(0, 7) === bitis.slice(0, 7)) {
    return `${Number(baslangic.slice(8))}–${tarih(bitis, true)}`;
  }
  return `${tarih(baslangic)}–${tarih(bitis, true)}`;
}

/** Noktanın üzerine gelince görünen metin: hafta, tarih aralığı, kesin oran. */
export function ipucuMetni(n: HaftaNoktasi): string {
  const oran = n.oran === null ? "veri yok" : formatOran(n.oran);
  const devam = n.devamEdiyor ? " (hafta devam ediyor)" : "";
  return `${n.no}. hafta · ${aralikMetni(n.baslangic, n.bitis)} · ${oran}${devam}`;
}

export interface CizimNoktasi {
  nokta: HaftaNoktasi;
  x: number;
  /** Verisiz haftada null. */
  y: number | null;
}

export interface Cizim {
  noktalar: CizimNoktasi[];
  /** Ardışık veri haftalarını birleştiren çizgi parçaları (boşlukta kesilir). */
  parcalar: string[];
  /** Y değeri (0–100) → piksel. */
  yKonumu: (oran: number) => number;
}

/** Grafiğin boyutu ve kenar boşlukları (piksel, viewBox). */
export type Cerceve = { readonly [K in keyof typeof GRAFIK]: number };

export function cizimHesapla(
  noktalar: readonly HaftaNoktasi[],
  cerceve: Cerceve = GRAFIK,
): Cizim {
  const { genislik, yukseklik, sol, sag, ust, alt } = cerceve;
  const icGenislik = genislik - sol - sag;
  const icYukseklik = yukseklik - ust - alt;
  const yKonumu = (oran: number) => ust + icYukseklik * (1 - oran / 100);
  const adim = noktalar.length > 1 ? icGenislik / (noktalar.length - 1) : 0;
  const cizimNoktalari = noktalar.map((nokta, i) => ({
    nokta,
    x: noktalar.length > 1 ? sol + i * adim : sol + icGenislik / 2,
    y: nokta.oran === null ? null : yKonumu(nokta.oran),
  }));

  const parcalar: string[] = [];
  let parca: string[] = [];
  for (const c of cizimNoktalari) {
    if (c.y === null) {
      if (parca.length > 1) parcalar.push(parca.join(" "));
      parca = [];
      continue;
    }
    parca.push(`${c.x.toFixed(1)},${c.y.toFixed(1)}`);
  }
  if (parca.length > 1) parcalar.push(parca.join(" "));

  return { noktalar: cizimNoktalari, parcalar, yKonumu };
}
