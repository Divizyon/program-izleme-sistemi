// Sürekli düşüş eğilimi · T-33.1 (US-33; AC-33.1–33.4)
//
// Son üç program haftasında oran üst üste iki kez düşen ekip (H1 > H2 > H3)
// "Sürekli Düşüş Eğilimi" etiketi alır. Kural belgesi:
// docs/kurallar/surekli-dusus.md.
//
//   - Program haftası: içinde en az bir oturum (etkinlik) planlanmış
//     Pazartesi–Pazar haftası, Türkiye saati. Oturum planlanmamış hafta
//     atlanır; H1, H2, H3 takvimde ardışık olmak zorunda değildir.
//   - H3 en son tamamlanmış program haftasıdır; içinde bulunulan hafta
//     hesaba girmez (T-31.0'daki "son biten hafta" kuralı).
//   - Haftanın oranı ve karşılaştırma T-31.0'a göre (lib/degisim.ts): oranlar
//     ekranda gösterildiği gibi bir ondalığa yuvarlanmış hâlleriyle
//     karşılaştırılır; eşitlik düşüş sayılmaz. Oranlardan biri yoksa etiket
//     yoktur.
//   - Etiket saklanmaz; her okumada yeniden hesaplanır. Yeni bir program
//     haftası bitince pencere kayar: H4 ≥ H3 olursa etiket kalkar.

import { haftalikDegisim, type HaftaAraligi } from "./degisim";
import { gunEkle, haftaAraligi, type Gun } from "./devam";

export const SUREKLI_DUSUS_ETIKETI = "Sürekli Düşüş Eğilimi";

/** Etiketin dayandığı haftalar ve oranlar (H1 → H2 → H3). */
export interface SurekliDusus {
  haftalar: readonly [HaftaAraligi, HaftaAraligi, HaftaAraligi];
  /** 0–100, bir ondalığa yuvarlanmış. */
  oranlar: readonly [number, number, number];
}

/**
 * Tamamlanmış program haftaları, eskiden yeniye: bugünün haftasından önce
 * biten ve içinde en az bir etkinlik olan haftalar.
 */
export function tamamlanmisProgramHaftalari(
  etkinlikGunleri: Iterable<Gun>,
  bugun: Gun,
): HaftaAraligi[] {
  const buHafta = haftaAraligi(bugun).baslangic;
  const baslangiclar = new Set<Gun>();
  for (const gun of etkinlikGunleri) {
    const bas = haftaAraligi(gun).baslangic;
    if (bas < buHafta) baslangiclar.add(bas);
  }
  return [...baslangiclar]
    .sort()
    .map((baslangic) => ({ baslangic, bitis: gunEkle(baslangic, 6) }));
}

const yuvarla = (d: number) => Math.round(d * 10) / 10;

/**
 * Son üç tamamlanmış program haftasında H1 > H2 > H3 ise etiketin dayanağı,
 * değilse null. `haftaOrani` haftanın ekip oranını verir (payda 0 ise null).
 */
export function surekliDusus(
  programHaftalari: readonly HaftaAraligi[],
  haftaOrani: (hafta: HaftaAraligi) => number | null,
): SurekliDusus | null {
  if (programHaftalari.length < 3) return null;
  const [h1, h2, h3] = programHaftalari.slice(-3);
  const [o1, o2, o3] = [h1, h2, h3].map(haftaOrani);
  if (o1 === null || o2 === null || o3 === null) return null;

  const ilk = haftalikDegisim(o2, o1);
  const son = haftalikDegisim(o3, o2);
  if (ilk?.yon !== "dusus" || son?.yon !== "dusus") return null;
  return {
    haftalar: [h1, h2, h3],
    oranlar: [yuvarla(o1), yuvarla(o2), yuvarla(o3)],
  };
}
