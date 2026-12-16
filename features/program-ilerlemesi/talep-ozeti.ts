import { istanbulGunu, type Gun } from "@/lib/devam";
import { talepSayilariniHesapla } from "@/lib/talep-yanit-ortalamasi";
import { yanitDurumu, yanitSuresiMs } from "@/lib/yanit-suresi";

import type { EkipSatiri } from "@/lib/program-ilerlemesi-secimi";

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
//     Medyan kaldırıldı. Süre ve yanıt durumu T-18.7'nin ortak hesabından
//     (lib/yanit-suresi.ts), 127 ile aynı.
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
    // Sayım ve ortalama tek hesaptan (lib/talep-yanit-ortalamasi.ts).
    const { gelen, yanitlanan, bekleyen, ortalamaYanitMs } =
      talepSayilariniHesapla(
        g.map((t) => ({
          durum: t.durum,
          // Ortak hesap (T-18.7, lib/yanit-suresi.ts); 127 ile aynı.
          yanitDurumu: yanitDurumu(t.ilkYanit),
          yanitSuresiMs: yanitSuresiMs(t.acilma, t.ilkYanit),
        })),
      );
    return {
      ekipId: e.id,
      ekipAdi: e.ad,
      toplam: gelen,
      yanitlanan,
      bekleyen,
      ortalamaYanitMs,
    };
  });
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
