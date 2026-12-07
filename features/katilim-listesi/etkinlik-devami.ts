import {
  katildiSayilir,
  oranHesapla,
  type DevamSonucu,
  type Gun,
  type KayitDurumu,
} from "@/lib/devam";

// Etkinlik bazında bireysel devam · T-20.0'ın güncel kuralı (PO, 6 Aralık 2026)
//
// Katılım Dijital Günlük'ten etkinlik bazında gelir (pizle_gunluk_v1). Bir
// katılımcı için yalnızca programa başladığı tarihten (ortak.squad_members.
// joined_on) sonraki, gerçekleşmiş etkinlikler sayılır; sonradan katılan kişi
// önceki etkinlikler yüzünden devamsız sayılmaz.
//
//   Katıldı + Online          → katıldı (paya ve paydaya girer)
//   Katılmadı + Mazeretli     → katılmadı (yalnızca paydaya girer)
//   Kaydı yok, senkron var    → Katılmadı
//   Kaydı yok, senkron yok    → Kayıt eksik (paydaya girmez)
//   Bireysel oran = katıldı / (katıldı + katılmadı) × 100
//
// Geçici yer: T-20.0 yeniden açıldı, lib/devam.ts etkinlik bazına geçecek
// (Esmanur). O PR gelince bu fonksiyon lib/devam.ts'teki karşılığıyla
// değiştirilir; liste yalnızca bireyselEtkinlikDevami'ni çağırır.

/** Katılım alınan bir etkinlik (Günlük). Duyuru gibi etkinlikler buraya gelmez. */
export interface Etkinlik {
  id: string;
  /** Etkinliğin günü, Türkiye saatiyle "YYYY-AA-GG". */
  gun: Gun;
  /** Kaynağın bu etkinlik için başarılı senkronu var mı? Yoksa kaydı olmayan "Kayıt eksik" olur. */
  senkronBasarili: boolean;
}

export interface EtkinlikKaydi {
  /** Eşleşmemiş kayıtta null; bu kayıtlar sayılmaz. */
  katilimciId: string | null;
  etkinlikId: string;
  durum: KayitDurumu;
}

export interface EtkinlikDevamGirdisi {
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
  /** Hesabın yapıldığı gün; bundan sonraki etkinlikler gerçekleşmemiştir. */
  bugun: Gun;
}

const GECERLI_DURUMLAR: ReadonlySet<string> = new Set([
  "attended",
  "absent",
  "excused",
  "online",
]);

/**
 * Katılımcının etkinlik → durum haritası. Dört değer dışındaki durumlar
 * sayılmaz. Aynı etkinlik için birden çok kayıt tek etkinlik sayılır; biri
 * katıldı sayılıyorsa etkinlik katıldı sayılır.
 */
function kayitHaritasi(
  kayitlar: readonly EtkinlikKaydi[],
  katilimciId: string,
): Map<string, KayitDurumu> {
  const harita = new Map<string, KayitDurumu>();
  for (const kayit of kayitlar) {
    if (kayit.katilimciId !== katilimciId) continue;
    if (!GECERLI_DURUMLAR.has(kayit.durum)) continue;
    const onceki = harita.get(kayit.etkinlikId);
    if (onceki !== undefined && katildiSayilir(onceki)) continue;
    harita.set(kayit.etkinlikId, kayit.durum);
  }
  return harita;
}

/**
 * Bir katılımcının etkinlik bazında devamı. baslangic: programa başladığı gün
 * (joined_on); o günkü etkinlik sayılır, öncekiler sayılmaz.
 */
export function bireyselEtkinlikDevami(
  katilimciId: string,
  baslangic: Gun,
  girdi: EtkinlikDevamGirdisi,
): DevamSonucu {
  const harita = kayitHaritasi(girdi.kayitlar, katilimciId);
  const gorulen = new Set<string>();

  let katildi = 0;
  let katilmadi = 0;
  let online = 0;
  let mazeretli = 0;
  let kayitEksik = 0;
  for (const etkinlik of girdi.etkinlikler) {
    if (gorulen.has(etkinlik.id)) continue;
    gorulen.add(etkinlik.id);
    if (etkinlik.gun > girdi.bugun || etkinlik.gun < baslangic) continue;

    const kayit = harita.get(etkinlik.id);
    if (kayit === undefined && !etkinlik.senkronBasarili) {
      kayitEksik++;
      continue;
    }
    const durum = kayit ?? "absent";
    if (katildiSayilir(durum)) katildi++;
    else katilmadi++;
    if (durum === "online") online++;
    if (durum === "excused") mazeretli++;
  }

  const payda = katildi + katilmadi;
  return {
    katildi,
    katilmadi,
    online,
    mazeretli,
    kayitEksik,
    payda,
    oran: oranHesapla(katildi, payda),
  };
}
