// Yüklenme iskeletinin boyutu (196): iskelet, gelecek verinin büyüklüğünde
// çizilsin ki yüklenince kutular uzayıp ekranı zıplatmasın. Squad sayısı
// iskelet çizilirken bilinmediği için gerçek ekran, kutularının yüksekliğini
// tarayıcıya sayı olarak yazar (localStorage; kişisel veri değil); sonraki
// ziyarette iskelet bu değerleri boyamadan önce uygular. İlk ziyarette kayıt
// yoktur: varsayılan (ağaç için AGAC_KUTUSU_EN_AZ_YUKSEKLIK) kalır.

import { AGAC_KUTUSU_EN_AZ_YUKSEKLIK } from "./agac-yerlesimi";

export const ISKELET_ANAHTARI = "pizle:katilimcilar:iskelet";
/** Kayıtlı genişlikle şimdiki arasındaki en çok fark; fazlaysa kayıt kullanılmaz. */
export const GENISLIK_FARKI = 0.1;

export interface IskeletBoyutu {
  agac: number;
  trend: number;
  genislik: number;
}

const sayiMi = (x: unknown): x is number =>
  typeof x === "number" && Number.isFinite(x) && x > 0;

/** Kaydedilecek metin; geçersiz sayıda null. Yalnız sayılar yazılır. */
export function iskeletBoyutuYaz(
  agac: number,
  trend: number,
  genislik: number,
): string | null {
  if (![agac, trend, genislik].every(sayiMi)) return null;
  return JSON.stringify({
    agac: Math.round(agac),
    trend: Math.round(trend),
    genislik: Math.round(genislik),
  } satisfies IskeletBoyutu);
}

/**
 * Kayıttan iskelet yükseklikleri. Kayıt yok, bozuk ya da genişlik çok
 * farklıysa (> %10) null: iskelet varsayılan boyunda kalır. Ağaç hiçbir
 * zaman varsayılan en azın altına inmez.
 */
export function iskeletBoyutuOku(
  ham: string | null,
  simdikiGenislik: number,
): { agac: number; trend: number } | null {
  if (!ham || !sayiMi(simdikiGenislik)) return null;
  let d: unknown;
  try {
    d = JSON.parse(ham);
  } catch {
    return null;
  }
  if (typeof d !== "object" || d === null) return null;
  const { agac, trend, genislik } = d as Record<string, unknown>;
  if (!sayiMi(agac) || !sayiMi(trend) || !sayiMi(genislik)) return null;
  if (Math.abs(simdikiGenislik / genislik - 1) > GENISLIK_FARKI) return null;
  return { agac: Math.max(AGAC_KUTUSU_EN_AZ_YUKSEKLIK, agac), trend };
}

/**
 * Sunucudan gelen iskelet HTML'inde, boyamadan önce çalışan küçük betik
 * (projede CSP yok; layout'taki mod betiğiyle aynı desen). iskeletBoyutuOku ile
 * aynı kurallar; testte birlikte sınanır.
 */
export const ISKELET_BETIGI = `(function(){try{var r=localStorage.getItem(${JSON.stringify(
  ISKELET_ANAHTARI,
)});if(!r)return;var d=JSON.parse(r);var a=document.querySelector("[data-iskelet-agac]");var t=document.querySelector("[data-iskelet-trend]");if(!a||!t||!d||typeof d!=="object")return;function s(x){return typeof x==="number"&&isFinite(x)&&x>0}if(!s(d.agac)||!s(d.trend)||!s(d.genislik))return;var w=a.offsetWidth;if(!s(w)||Math.abs(w/d.genislik-1)>${GENISLIK_FARKI})return;a.style.minHeight=Math.max(${AGAC_KUTUSU_EN_AZ_YUKSEKLIK},d.agac)+"px";t.style.minHeight=d.trend+"px"}catch(e){}})()`;
