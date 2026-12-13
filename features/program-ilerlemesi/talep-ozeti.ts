import { istanbulGunu, type Gun } from "@/lib/devam";

import type { EkipSatiri } from "./liste";

// Ekip bazında talep özeti · E6-T08 (F6.3 AC-02, AC-03, AC-04, AC-05)
//
// Seçili sprintte her aktif ekip için toplam, yanıtlanan ve yanıt bekleyen
// talep sayısı ile ortalama ilk yanıt süresi. Kurallar (Sıla Ergezen,
// 12 Aralık; T-18.7):
//   - Talep = Öneri ve Destek'teki her kayıt; türler tek toplamda.
//   - Geri alınan / silinen talep (cancelled) hiçbir sayıya girmez.
//   - Yanıtlandı = ilk yanıt zamanı dolu; bekliyor = boş. Durum bu ayrımda
//     kullanılmaz (Üstlendi ama yanıtsız talep bekliyor sayılır; çözülmüş ya
//     da kapatılmış olması gerekmez).
//   - Ortalama ilk yanıt süresi = açılış → ilk yanıt; bekleyen talep girmez.
//     Medyan kaldırıldı, 127 ile aynı yöntem.
//   - Yeniden açılan talepte ilk yanıt esas alınır; süre değişmez.
//   - Mentorların açtığı talepte ekip boş gelir; ekip tablosuna girmez.
//   - Sprint: açılma gününün (Türkiye saati) düştüğü sprint.
// Talep içeriği, mesajlar ve talep sahibi bu modele hiç girmez.

/** Günlük talep durum kodları (T-18.7). */
export type TalepDurumu =
  "open" | "claimed" | "answered" | "closed" | "cancelled";

/** Bir talebin bu ekranda kullanılan alanları (E6-T07 okuması). */
export interface Talep {
  /** Talebin açıldığı gündeki ekip (ortak.squads.id); mentor talebinde null. */
  ekipId: number | null;
  /** Açılma anı (ISO). */
  acilma: string;
  /** İlk yanıt anı (ISO); yanıt yoksa null. */
  ilkYanit: string | null;
  durum: TalepDurumu;
}

export interface EkipTalepOzeti {
  ekipId: number;
  ekipAdi: string;
  toplam: number;
  yanitlanan: number;
  bekleyen: number;
  /** Ortalama ilk yanıt süresi (ms); yanıtlanan yoksa null. */
  ortalamaYanitMs: number | null;
}

/** Açılış → ilk yanıt (ms); yanıt yoksa ya da zaman okunamazsa null. */
export function ilkYanitSuresi(
  t: Pick<Talep, "acilma" | "ilkYanit">,
): number | null {
  if (t.ilkYanit === null) return null;
  const sure = Date.parse(t.ilkYanit) - Date.parse(t.acilma);
  return Number.isNaN(sure) || sure < 0 ? null : sure;
}

/** Açılma günü (Türkiye saati) [baslangic, bitis] aralığında mı. */
function sprintte(t: Talep, baslangic: Gun, bitis: Gun): boolean {
  const an = new Date(t.acilma);
  if (Number.isNaN(an.getTime())) return false;
  const gun = istanbulGunu(an);
  return baslangic <= gun && gun <= bitis;
}

/**
 * Ekiplerin talep özeti, ekip tablosuyla aynı sırada. Talebi olmayan aktif
 * ekip 0 ile görünür.
 */
export function ekipTalepOzeti(
  talepler: readonly Talep[],
  ekipler: readonly EkipSatiri[],
  sprint: { baslangic: Gun; bitis: Gun },
): EkipTalepOzeti[] {
  const gruplar = new Map<number, Talep[]>();
  for (const t of talepler) {
    if (t.durum === "cancelled" || t.ekipId === null) continue;
    if (!sprintte(t, sprint.baslangic, sprint.bitis)) continue;
    const g = gruplar.get(t.ekipId);
    if (g) g.push(t);
    else gruplar.set(t.ekipId, [t]);
  }

  return ekipler.map((e) => {
    const g = gruplar.get(e.id) ?? [];
    const sureler = g
      .map(ilkYanitSuresi)
      .filter((s): s is number => s !== null);
    const yanitlanan = g.filter((t) => t.ilkYanit !== null).length;
    return {
      ekipId: e.id,
      ekipAdi: e.ad,
      toplam: g.length,
      yanitlanan,
      bekleyen: g.length - yanitlanan,
      ortalamaYanitMs:
        sureler.length === 0
          ? null
          : sureler.reduce((a, b) => a + b, 0) / sureler.length,
    };
  });
}

const DAKIKA = 60_000;
const SAAT = 60 * DAKIKA;
const GUN = 24 * SAAT;

/** Süre metni: "2 g 3 sa", "3 sa 20 dk", "45 dk", "1 dk'dan az". */
export function sureMetni(ms: number): string {
  if (ms < DAKIKA) return "1 dk'dan az";
  const dk = Math.round(ms / DAKIKA);
  if (dk < 60) return `${dk} dk`;
  if (ms < GUN) {
    const sa = Math.floor(dk / 60);
    const kalan = dk % 60;
    return kalan === 0 ? `${sa} sa` : `${sa} sa ${kalan} dk`;
  }
  const g = Math.floor(ms / GUN);
  const sa = Math.round((ms - g * GUN) / SAAT);
  return sa === 0 ? `${g} g` : `${g} g ${sa} sa`;
}

export const TALEP_OZETI_METINLERI = {
  baslik: "Talep özeti",
  veriYok: "Veri yok",
  sprintYok: "Talep özeti için sprint seçin.",
  ekip: "Ekip",
  toplam: "Toplam",
  yanitlanan: "Yanıtlanan",
  bekleyen: "Yanıt bekleyen",
  ortalama: "Ortalama ilk yanıt süresi",
} as const;
