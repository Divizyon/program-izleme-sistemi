import type { EkipSerisi } from "@/lib/ekip-haftalik-devam";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";
import {
  cizimHesapla,
  GRAFIK,
  ipucuMetni,
  type Cerceve,
  type Cizim,
} from "@/lib/haftalik-grafik";

// Ekip karşılaştırma grafiğinin çizim hesabı (saf; EkipKarsilastirmaGrafigi.tsx
// çizer). Eksenler ve hafta kuralları T-30.1 ile aynı (lib/haftalik-grafik.ts).
//
// Her ekip ayrı renk ve desenle çizilir; çizginin ucunda ekibin adı yazar.
// Renk tek başına bilgi taşımaz (DESIGN_RULES §2, §9): ad, desen, ipucu ve
// ekran okuyucu tablosu da ekibi söyler.

/** Sağda ekip adları için yer bırakılır. */
export const KARSILASTIRMA_CERCEVESI: Cerceve = { ...GRAFIK, sag: 148 };

/**
 * Grafik serisi renkleri (DESIGN_RULES · grafik serisi paleti). Tailwind
 * sınıfları tam yazılır ki derleme bulabilsin. Ekip sayısı paleti aşarsa
 * renkler başa döner; desen farkı ayrımı sürdürür.
 */
export const SERI_RENKLERI = [
  { cizgi: "stroke-chart-1", dolgu: "fill-chart-1", zemin: "bg-chart-1" },
  { cizgi: "stroke-chart-2", dolgu: "fill-chart-2", zemin: "bg-chart-2" },
  { cizgi: "stroke-chart-3", dolgu: "fill-chart-3", zemin: "bg-chart-3" },
  { cizgi: "stroke-chart-4", dolgu: "fill-chart-4", zemin: "bg-chart-4" },
  { cizgi: "stroke-chart-5", dolgu: "fill-chart-5", zemin: "bg-chart-5" },
  { cizgi: "stroke-chart-6", dolgu: "fill-chart-6", zemin: "bg-chart-6" },
  { cizgi: "stroke-chart-7", dolgu: "fill-chart-7", zemin: "bg-chart-7" },
  { cizgi: "stroke-chart-8", dolgu: "fill-chart-8", zemin: "bg-chart-8" },
] as const;

/** Çizgi desenleri (SVG stroke-dasharray); düz, kesik, noktalı, kesik-noktalı. */
export const SERI_DESENLERI = [undefined, "8 4", "2 4", "10 4 2 4"] as const;

export interface SeriStili {
  renk: (typeof SERI_RENKLERI)[number];
  desen: (typeof SERI_DESENLERI)[number];
}

/**
 * Ekibin sırasına göre rengi ve deseni. Sıra ekip kimliğine göre olduğu için
 * (lib/ekip-haftalik-devam.ts) bir ekibin stili, başka bir ekip gizlenince ya
 * da yeni ekip eklenince değişmez.
 */
export function seriStili(sira: number): SeriStili {
  return {
    renk: SERI_RENKLERI[sira % SERI_RENKLERI.length],
    desen: SERI_DESENLERI[sira % SERI_DESENLERI.length],
  };
}

/**
 * Lejanttaki kutu: gizli ekibi gösterir, görüneni gizler. Yeni küme döner
 * (React durumu değişmez kalır).
 */
export function gorunurluguDegistir(
  gizli: ReadonlySet<string>,
  ekipId: string,
): ReadonlySet<string> {
  const yeni = new Set(gizli);
  if (yeni.has(ekipId)) yeni.delete(ekipId);
  else yeni.add(ekipId);
  return yeni;
}

/** Noktanın üzerine gelince: ekip, hafta, tarih aralığı ve kesin oran. */
export function ekipIpucuMetni(ekip: string, nokta: HaftaNoktasi): string {
  return `${ekip} · ${ipucuMetni(nokta)}`;
}

export interface SeriCizimi {
  ekip: EkipSerisi;
  stil: SeriStili;
  cizim: Cizim;
}

/** Her ekibin çizimi; x konumları bütün ekiplerde aynıdır (aynı haftalar). */
export function serileriCiz(seriler: readonly EkipSerisi[]): SeriCizimi[] {
  return seriler.map((ekip, sira) => ({
    ekip,
    stil: seriStili(sira),
    cizim: cizimHesapla(ekip.noktalar, KARSILASTIRMA_CERCEVESI),
  }));
}

export interface UcEtiketi {
  ekipId: string;
  ad: string;
  /** Çizginin son noktası (etiketin bağlandığı yer). */
  x: number;
  y: number;
  /** Etiketin yazıldığı yükseklik; üst üste binmesin diye kaydırılmış olabilir. */
  etiketY: number;
}

/** Etiketler arasında en az bu kadar piksel (text-label 16px satır). */
export const ETIKET_ARALIGI = 14;

/**
 * Görünen her ekip için çizginin son veri noktasının yanında ad etiketi.
 * Verisi hiç olmayan ekip etiket almaz (lejantta görünür). Yakın düşen
 * etiketler üst üste binmesin diye aşağı doğru itilir; grafiğin altını
 * aşarsa yukarı geri çekilir.
 */
export function ucEtiketleri(cizimler: readonly SeriCizimi[]): UcEtiketi[] {
  const { ust, yukseklik, alt } = KARSILASTIRMA_CERCEVESI;
  const etiketler: UcEtiketi[] = [];
  for (const { ekip, cizim } of cizimler) {
    const son = [...cizim.noktalar].reverse().find((n) => n.y !== null);
    if (!son || son.y === null) continue;
    etiketler.push({
      ekipId: ekip.id,
      ad: ekip.ad,
      x: son.x,
      y: son.y,
      etiketY: son.y,
    });
  }
  etiketler.sort((a, b) => a.y - b.y || a.ad.localeCompare(b.ad, "tr"));
  for (let i = 1; i < etiketler.length; i++) {
    const enAz = etiketler[i - 1].etiketY + ETIKET_ARALIGI;
    if (etiketler[i].etiketY < enAz) etiketler[i].etiketY = enAz;
  }
  const taban = yukseklik - alt;
  for (let i = etiketler.length - 1; i >= 0; i--) {
    const enCok =
      i === etiketler.length - 1
        ? taban
        : etiketler[i + 1].etiketY - ETIKET_ARALIGI;
    if (etiketler[i].etiketY > enCok)
      etiketler[i].etiketY = Math.max(ust, enCok);
  }
  return etiketler;
}
