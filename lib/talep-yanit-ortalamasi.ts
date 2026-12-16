import { GERI_ALINAN_DURUM, type TurGrubu } from "@/lib/gunluk-talep";
import type { GunlukTalepVerisi } from "@/lib/gunluk-talep-okuma";
import type { YanitDurumu } from "@/lib/yanit-suresi";

// Destek talepleri: gelen, yanıtlanan, bekleyen ve ortalama ilk yanıt süresi
// (E8-T04, IZL-US8.1.4). Direktörlük özetinin Destek kartı bunu kullanır.
//
// Tek hesap (TL Selçuk, 16 Aralık): Günlük aktifliği (E4-T03, 127), ekip talep
// özeti (E6-T08, 149) ve bu özet aynı `talepSayilariniHesapla` fonksiyonunu
// çağırır; sayım ve ortalama başka yerde yeniden yazılmaz.
//
// Yeni bir kural değildir: T-18.7'nin ortak hesabı (lib/yanit-suresi.ts,
// lib/gunluk-talep-yanit.ts) aynen uygulanır; burada yeniden hesaplanmaz.
//   - Yanıt durumu ve yanıt süresi okumadan gelen `yanitDurumu` ve
//     `yanitSuresiMs` alanlarıdır.
//   - Geri alınan (cancelled) talep hiçbir sayıya girmez.
//   - Yanıtlandı = ilk yanıt dolu (durum bu ayrımda kullanılmaz); bekleyen =
//     ilk yanıt boş. Bu yüzden:
//       · open ya da claimed talebin ilk yanıtı YOKSA bekleyen sayılır ve
//         süreye girmez (ör. üstlenilmiş ama yanıtsız talep);
//       · open ya da claimed talebin ilk yanıtı VARSA (üstlenip yazışılmış ya
//         da yeniden açılmış) yanıtlanmıştır, süresi ortalamaya girer;
//       · answered ve closed talep, ilk yanıtı varsa yanıtlanmıştır.
//     E6-T08 (features/program-ilerlemesi/talep-ozeti.ts, kart 149) ve E4-T03
//     aynı kuralı uygular, TL QA'dan geçti (docs/kurallar/ekip-talep-ozeti.md).
//   - Yeniden açılan talepte ilk yanıt esastır; süre değişmez.
//   - Ortalama = yanıtlananların süresinin ortalaması; süresi null olan
//     (ilk yanıt açılıştan önce gibi hatalı veri) girmez.
// Talep içeriği, mesajları, talep sahibi ve tür kodu bu sonuca hiç girmez.

/**
 * Özetin kapsamı (tek yerde): Öneri ve Destek birlikte. Okuma zaten yalnız bu
 * iki grubun taleplerini, programın başından bugüne verir; `other` ve
 * tanımsız tür okumada düşer. E6-T08 ve E4-T03 de iki grubu birlikte sayar.
 */
export const OZET_TALEP_KAPSAMI: ReadonlySet<TurGrubu> = new Set<TurGrubu>([
  "oneri",
  "destek",
]);

/** Üç ekranın da verebileceği en küçük talep biçimi. */
export interface YanitHesabiTalebi {
  /** Güncel durum kodu; "cancelled" hiçbir sayıya girmez. */
  durum: string;
  /** T-18.7: ilk yanıt varsa "yanitlandi". */
  yanitDurumu: YanitDurumu;
  /** T-18.7: açılıştan ilk yanıta süre (ms); yanıt yoksa null. */
  yanitSuresiMs: number | null;
}

export interface TalepYanitOzeti {
  /** Sayılan talep: geri alınmamış. */
  gelen: number;
  yanitlanan: number;
  bekleyen: number;
  /** Yanıtlananların ortalama ilk yanıt süresi (ms); yanıtlanan yoksa null. */
  ortalamaYanitMs: number | null;
}

/** Sayım ve ortalama: tek hesap. Tür ya da ekip süzmesi çağıranda kalır. */
export function talepSayilariniHesapla(
  talepler: readonly YanitHesabiTalebi[],
): TalepYanitOzeti {
  const sayilanlar = talepler.filter((t) => t.durum !== GERI_ALINAN_DURUM);
  const yanitlananlar = sayilanlar.filter(
    (t) => t.yanitDurumu === "yanitlandi",
  );
  const sureler = yanitlananlar
    .map((t) => t.yanitSuresiMs)
    .filter((s): s is number => s !== null);
  return {
    gelen: sayilanlar.length,
    yanitlanan: yanitlananlar.length,
    bekleyen: sayilanlar.length - yanitlananlar.length,
    ortalamaYanitMs:
      sureler.length === 0
        ? null
        : sureler.reduce((a, b) => a + b, 0) / sureler.length,
  };
}

/** Özetin hesabı: kapsamdaki (Öneri ve Destek) talepler üzerinden. */
export function talepYanitOzeti(
  talepler: readonly GunlukTalepVerisi[],
  kapsam: ReadonlySet<TurGrubu> = OZET_TALEP_KAPSAMI,
): TalepYanitOzeti {
  return talepSayilariniHesapla(talepler.filter((t) => kapsam.has(t.turGrubu)));
}
