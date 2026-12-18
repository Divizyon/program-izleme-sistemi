// Direktörlük özeti · ay sonu değerlerinin saklanması · E8-T09 (IZL-US8.2.3)
//
// Saf kısım: ne zaman yazılır, hangi ay için, hangi satırlar. Tablo
// (divizyon-veri migration'ı), Vercel Cron rotası ve metrik anahtarları
// sonraki adımda bağlanır; bu dosya veritabanına dokunmaz.
//
//   - Değer ayın son günü 23:00–23:59 arasında (Europe/Istanbul) alınır
//     (PO, 16 Aralık). Aynı rotanın iki günlük cron kaydı var (20:00 ve
//     20:30 UTC); Hobby planında ikisi de 20:00–20:59 UTC (= 23:00–23:59
//     TR) içinde bir dakikada çalışır. Rota yalnızca `aySonuKayitAni`
//     doğruysa yazar.
//     Aynı satır ikinci kez yazılmadığı için ikinci çalıştırma, ilkinde
//     okunamayan metrikleri tamamlar (Selçuk, 17 Aralık).
//   - Tabloda ay, ayın ilk günüdür ("2026-11-01"); (ay, metrik) tekildir,
//     satır yalnızca eklenir.
//   - Kaynağı okunamayan metriğin satırı yazılmaz; ekranda E8-T08'in
//     "önceki ay verisi yok" durumu görünür (Selçuk, 16 Aralık).
//   - Kasım 2026'nın ay sonu değeri yok: devreye alınırken bir kez
//     hesaplanıp kısmi olarak işaretlenir.

import type { Ay } from "@/lib/aylik-degisim";

/** Kasım 2026: saklanmış değeri olmayan ilk ay; bir kez, kısmi yazılır. */
export const KISMI_ILK_AY: Ay = "2026-11";

/** Ay sonu değerinin alındığı saat (Europe/Istanbul): 23:00–23:59. */
export const KAYIT_SAATI = 23;

const gunSaatBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

function istanbulParcalari(an: Date): {
  yil: number;
  ay: number;
  gun: number;
  saat: number;
} {
  const p = gunSaatBicimi.formatToParts(an);
  const al = (t: Intl.DateTimeFormatPartTypes) =>
    Number(p.find((x) => x.type === t)?.value);
  return { yil: al("year"), ay: al("month"), gun: al("day"), saat: al("hour") };
}

/** Bir anın Türkiye saatine göre ayın son günü olup olmadığı. */
export function ayinSonGunuMu(an: Date): boolean {
  const { yil, ay, gun } = istanbulParcalari(an);
  const aydakiGun = new Date(Date.UTC(yil, ay, 0)).getUTCDate();
  return gun === aydakiGun;
}

/**
 * Ay sonu kaydının alınacağı an mı: ayın son günü, 23:00–23:59 (TR).
 * Cron yanlış saatte ya da elle tetiklenirse yazma yapılmaz.
 */
export function aySonuKayitAni(an: Date): boolean {
  return ayinSonGunuMu(an) && istanbulParcalari(an).saat === KAYIT_SAATI;
}

/** Tablodaki ay sütunu: ayın ilk günü, "2026-11" → "2026-11-01". */
export function kayitAyi(ay: Ay): string {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ay))
    throw new Error(`Geçersiz ay: ${ay}`);
  return `${ay}-01`;
}

/** Bir metriğin ay sonundaki okuması; kaynak okunamadıysa `deger` null. */
export interface MetrikOkumasi {
  anahtar: string;
  deger: number | null;
}

/** Tabloya eklenecek satır (sütun adları migration'la birlikte kesinleşir). */
export interface AySonuSatiri {
  month: string;
  metric_key: string;
  value: number;
  is_partial: boolean;
}

/**
 * Ay sonu satırları. Kaynağı okunamayan (null) ya da sayı olmayan değer
 * yazılmaz; aynı anahtar iki kez gelirse hata verir (tabloda tekil).
 */
export function aySonuSatirlari(
  ay: Ay,
  okumalar: readonly MetrikOkumasi[],
  kismi: boolean,
): AySonuSatiri[] {
  const month = kayitAyi(ay);
  const gorulen = new Set<string>();
  const satirlar: AySonuSatiri[] = [];
  for (const { anahtar, deger } of okumalar) {
    if (gorulen.has(anahtar)) throw new Error(`Tekrarlanan metrik: ${anahtar}`);
    gorulen.add(anahtar);
    if (deger === null || !Number.isFinite(deger)) continue;
    satirlar.push({
      month,
      metric_key: anahtar,
      value: deger,
      is_partial: kismi,
    });
  }
  return satirlar;
}
