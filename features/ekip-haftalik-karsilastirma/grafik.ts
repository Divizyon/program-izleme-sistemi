import type { EkipSerisi } from "@/lib/ekip-haftalik-devam";
import type { CSSProperties } from "react";
import type { HaftaNoktasi } from "@/lib/haftalik-devam";
import {
  cizimHesapla,
  ipucuMetni,
  type Cerceve,
  type Cizim,
} from "@/lib/haftalik-grafik";

// Ekip karşılaştırma grafiğinin çizim hesabı (saf; EkipKarsilastirmaGrafigi.tsx
// çizer). Y ekseni ve hafta kuralları T-30.1 ile aynı (lib/haftalik-grafik.ts).
//
// Her ekip ayrı renk ve desenle çizilir; çizginin ucunda ekibin adı yazar.
// Renk tek başına bilgi taşımaz (DESIGN_RULES §2, §9): ad, desen, hafta kutusu
// ve ekran okuyucu tablosu da ekibi söyler.
//
// Haftalar eşit genişlikte sütunlardır; nokta sütunun ortasında durur. Fare
// bir sütunun üzerine gelince o haftanın kutusu açılır (haftaDokumu).

/**
 * Grafiğin boyutu (viewBox). Solda eksen yazıları ("tam devam", "Başlangıç"),
 * sağda ekip adları ve desen örnekleri için yer bırakılır.
 */
export const KARSILASTIRMA_CERCEVESI: Cerceve = {
  genislik: 900,
  yukseklik: 420,
  sol: 112,
  sag: 190,
  ust: 24,
  alt: 72,
};

/** Çizim alanının sınırları (viewBox pikseli). */
export function cizimAlani(cerceve: Cerceve = KARSILASTIRMA_CERCEVESI) {
  const { genislik, yukseklik, sol, sag, ust, alt } = cerceve;
  return { sol, sag: genislik - sag, ust, alt: yukseklik - alt };
}

/** Bir hafta sütununun genişliği. */
export function sutunGenisligi(
  haftaSayisi: number,
  cerceve: Cerceve = KARSILASTIRMA_CERCEVESI,
): number {
  const { sol, sag } = cizimAlani(cerceve);
  return haftaSayisi > 0 ? (sag - sol) / haftaSayisi : 0;
}

/**
 * Grafik serisi renkleri (DESIGN_RULES · grafik serisi paleti). İlk sekiz ekip
 * paletten renk alır; sonrakilerin rengi sırasından hesaplanır: renk
 * çemberinde altın açıyla (≈137,5°) ilerlenir, böylece ekip sayısı ne kadar
 * artarsa artsın komşu ekipler birbirinden uzak tonlar alır (deneme/ui-ux,
 * 16 Aralık). Renk sıradan geldiği için bir ekip her açılışta aynı renktedir;
 * rastgele değildir. Renk `--seri` değişkeniyle verilir: öğeye `renk.stil`
 * yazılır, sınıflar (stroke-/fill-/bg-(--seri)) onu kullanır.
 */
export const SERI_RENKLERI = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
  "var(--color-chart-6)",
  "var(--color-chart-7)",
  "var(--color-chart-8)",
] as const;

const ALTIN_ACI = 137.508;

/**
 * Sıradaki ekibin rengi. Paletteki ilk sekizde CSS değişkeni; sonrakilerde
 * yalnızca ton açısı (derece) döner, rengin kendisi globals.css'teki
 * `.seri-ton` sınıfında kurulur (bileşende renk fonksiyonu yazılmaz).
 */
export function seriRengi(
  sira: number,
): { tur: "palet"; deger: string } | { tur: "ton"; deger: string } {
  if (sira < SERI_RENKLERI.length)
    return { tur: "palet", deger: SERI_RENKLERI[sira] };
  const ton = Math.round(
    ((sira - SERI_RENKLERI.length) * ALTIN_ACI + 20) % 360,
  );
  return { tur: "ton", deger: String(ton) };
}

export interface SeriRengi {
  cizgi: string;
  dolgu: string;
  zemin: string;
  /** Karşılaştırma için: palet değişkeni ya da "ton:<derece>". */
  deger: string;
  stil: CSSProperties;
}

function seriRengiStili(sira: number): SeriRengi {
  const r = seriRengi(sira);
  const on = r.tur === "ton" ? "seri-ton " : "";
  return {
    cizgi: `${on}stroke-(--seri)`,
    dolgu: `${on}fill-(--seri)`,
    zemin: `${on}bg-(--seri)`,
    deger: r.tur === "ton" ? `ton:${r.deger}` : r.deger,
    stil: {
      [r.tur === "ton" ? "--seri-ton" : "--seri"]: r.deger,
    } as CSSProperties,
  };
}

/** Çizgi desenleri (SVG stroke-dasharray); düz, kesik, noktalı, kesik-noktalı. */
export const SERI_DESENLERI = [undefined, "10 5", "1.5 4", "8 3 2 3"] as const;

export interface SeriStili {
  renk: SeriRengi;
  desen: (typeof SERI_DESENLERI)[number];
}

/**
 * Ekibin sırasına göre rengi ve deseni. Sıra ekip kimliğine göre olduğu için
 * (lib/ekip-haftalik-devam.ts) bir ekibin stili, başka bir ekip gizlenince ya
 * da yeni ekip eklenince değişmez.
 */
export function seriStili(sira: number): SeriStili {
  return {
    renk: seriRengiStili(sira),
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

/**
 * Lejanttaki ekip adı: ekibi öne çıkarır; aynı ekibe ikinci kez basınca
 * seçim kalkar.
 */
export function secimiDegistir(
  secili: string | null,
  ekipId: string,
): string | null {
  return secili === ekipId ? null : ekipId;
}

/** Bir ekibin bir haftadaki kesin değeri: ekip, hafta, tarih aralığı, oran. */
export function ekipIpucuMetni(ekip: string, nokta: HaftaNoktasi): string {
  return `${ekip} · ${ipucuMetni(nokta)}`;
}

export interface SeriCizimi {
  ekip: EkipSerisi;
  stil: SeriStili;
  cizim: Cizim;
}

/**
 * Her ekibin çizimi; x konumları bütün ekiplerde aynıdır (aynı haftalar).
 * Noktalar hafta sütunlarının ortasındadır.
 */
export function serileriCiz(seriler: readonly EkipSerisi[]): SeriCizimi[] {
  const haftaSayisi = seriler[0]?.noktalar.length ?? 0;
  const yarim = sutunGenisligi(haftaSayisi) / 2;
  const cerceve: Cerceve = {
    ...KARSILASTIRMA_CERCEVESI,
    sol: KARSILASTIRMA_CERCEVESI.sol + yarim,
    sag: KARSILASTIRMA_CERCEVESI.sag + yarim,
  };
  return seriler.map((ekip, sira) => ({
    ekip,
    stil: seriStili(sira),
    cizim: cizimHesapla(ekip.noktalar, cerceve),
  }));
}

/**
 * Hafta, fare ancak haftanın noktasına bu kadar yakınken (viewBox pikseli,
 * iki yanda) etkin olur; aradaki boşlukta kılavuz çizgi ve kutu kapanır.
 */
export const HAFTA_YAKINLIGI = 24;

/**
 * Fare konumundaki (viewBox x) hafta: en yakın haftanın noktası
 * HAFTA_YAKINLIGI içindeyse o hafta, değilse null.
 */
export function konumdakiHafta(x: number, haftaSayisi: number): number | null {
  const { sol, sag } = cizimAlani();
  if (haftaSayisi === 0 || x < sol || x >= sag) return null;
  const sutun = sutunGenisligi(haftaSayisi);
  const i = Math.min(haftaSayisi - 1, Math.floor((x - sol) / sutun));
  const orta = sol + sutun * (i + 0.5);
  return Math.abs(x - orta) <= Math.min(HAFTA_YAKINLIGI, sutun / 2) ? i : null;
}

/**
 * Görünen hiçbir ekibin verisi olmayan haftalar (sayılan etkinlik yok).
 * Grafikte sütun soluk gölgelenir ve "Etkinlik yok" yazar.
 */
export function bosHaftalar(cizimler: readonly SeriCizimi[]): number[] {
  const haftaSayisi = cizimler[0]?.ekip.noktalar.length ?? 0;
  const bos: number[] = [];
  for (let i = 0; i < haftaSayisi; i++) {
    if (cizimler.every((c) => c.ekip.noktalar[i]?.oran == null)) bos.push(i);
  }
  return bos;
}

export interface Cakisma {
  hafta: number;
  x: number;
  y: number;
  /** Aynı noktada üst üste binen ekip sayısı (en az 3). */
  sayi: number;
}

/** Bu kadar ya da daha fazla ekip aynı noktadaysa noktanın yanına sayı yazılır. */
export const CAKISMA_ESIGI = 3;

/**
 * Aynı haftada aynı oranda (ekranda gösterildiği gibi bir ondalığa
 * yuvarlanmış) üç ya da daha fazla ekip: noktalar üst üste biner, gözle
 * ayrılmaz. İki ekibin çakışması işaretlenmez.
 */
export function cakismalar(cizimler: readonly SeriCizimi[]): Cakisma[] {
  const sonuc: Cakisma[] = [];
  const haftaSayisi = cizimler[0]?.cizim.noktalar.length ?? 0;
  for (let i = 0; i < haftaSayisi; i++) {
    const gruplar = new Map<number, { x: number; y: number; sayi: number }>();
    for (const { cizim } of cizimler) {
      const n = cizim.noktalar[i];
      if (!n || n.y === null || n.nokta.oran === null) continue;
      const anahtar = Math.round(n.nokta.oran * 10);
      const g = gruplar.get(anahtar);
      if (g) g.sayi++;
      else gruplar.set(anahtar, { x: n.x, y: n.y, sayi: 1 });
    }
    for (const g of gruplar.values()) {
      if (g.sayi >= CAKISMA_ESIGI) sonuc.push({ hafta: i, ...g });
    }
  }
  return sonuc;
}

export interface HaftaSatiri {
  ekipId: string;
  ad: string;
  oran: number;
  stil: SeriStili;
}

export interface HaftaDokumu {
  nokta: HaftaNoktasi;
  /** Görünen ekiplerin o haftaki oranı, yüksekten düşüğe; verisi olmayan yok. */
  satirlar: HaftaSatiri[];
}

/**
 * Hafta sütununun üzerine gelince açılan kutunun içeriği: haftanın tarih
 * aralığı ve görünen bütün ekiplerin o haftaki kesin oranı.
 */
export function haftaDokumu(
  cizimler: readonly SeriCizimi[],
  hafta: number,
): HaftaDokumu | null {
  const nokta = cizimler[0]?.ekip.noktalar[hafta];
  if (!nokta) return null;
  const satirlar: HaftaSatiri[] = [];
  for (const { ekip, stil } of cizimler) {
    const oran = ekip.noktalar[hafta]?.oran;
    if (oran == null) continue;
    satirlar.push({ ekipId: ekip.id, ad: ekip.ad, oran, stil });
  }
  satirlar.sort((a, b) => b.oran - a.oran || a.ad.localeCompare(b.ad, "tr"));
  return { nokta, satirlar };
}

export interface UcEtiketi {
  ekipId: string;
  ad: string;
  stil: SeriStili;
  /** Çizginin son noktası. */
  x: number;
  y: number;
  /** Etiketin yazıldığı yükseklik; üst üste binmesin diye kaydırılmış olabilir. */
  etiketY: number;
}

/** Etiketler arasında en az bu kadar piksel (viewBox). */
export const ETIKET_ARALIGI = 18;

/**
 * Görünen her ekip için çizginin son veri noktasının hizasında, grafiğin
 * sağında ad etiketi. Verisi hiç olmayan ekip etiket almaz (lejantta
 * görünür). Aynı ya da yakın değerde biten ekiplerin etiketleri alt alta,
 * kümenin ortası çizgilerin bittiği yere denk gelecek biçimde dizilir;
 * grafiğin üstünü ya da altını aşmaz.
 */
export function ucEtiketleri(cizimler: readonly SeriCizimi[]): UcEtiketi[] {
  const { ust, alt } = cizimAlani();
  const etiketler: UcEtiketi[] = [];
  for (const { ekip, stil, cizim } of cizimler) {
    const son = [...cizim.noktalar].reverse().find((n) => n.y !== null);
    if (!son || son.y === null) continue;
    etiketler.push({
      ekipId: ekip.id,
      ad: ekip.ad,
      stil,
      x: son.x,
      y: son.y,
      etiketY: son.y,
    });
  }
  etiketler.sort((a, b) => a.y - b.y || a.ad.localeCompare(b.ad, "tr"));

  // Yakın düşenleri kümele; kümeyi ortası gerçek konumların ortalamasında
  // olacak biçimde alt alta diz.
  const kumeler: UcEtiketi[][] = [];
  for (const e of etiketler) {
    const k = kumeler.at(-1);
    if (k && e.y - k[k.length - 1].y < ETIKET_ARALIGI) k.push(e);
    else kumeler.push([e]);
  }
  for (const k of kumeler) {
    const orta = k.reduce((t, e) => t + e.y, 0) / k.length;
    const bas = orta - ((k.length - 1) * ETIKET_ARALIGI) / 2;
    k.forEach((e, i) => (e.etiketY = bas + i * ETIKET_ARALIGI));
  }

  // Kümeler kaydırılınca komşu kümeye binmesin; sonra sınırlar içine çek.
  for (let i = 1; i < etiketler.length; i++) {
    const enAz = etiketler[i - 1].etiketY + ETIKET_ARALIGI;
    if (etiketler[i].etiketY < enAz) etiketler[i].etiketY = enAz;
  }
  for (let i = etiketler.length - 1; i >= 0; i--) {
    const enCok =
      i === etiketler.length - 1
        ? alt
        : etiketler[i + 1].etiketY - ETIKET_ARALIGI;
    if (etiketler[i].etiketY > enCok) etiketler[i].etiketY = enCok;
  }
  for (let i = 0; i < etiketler.length; i++) {
    const enAz = i === 0 ? ust : etiketler[i - 1].etiketY + ETIKET_ARALIGI;
    if (etiketler[i].etiketY < enAz) etiketler[i].etiketY = enAz;
  }
  return etiketler;
}
