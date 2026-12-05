// Ortak iş sayım kuralı · T-53.0
//
// US-47, 53, 54, 55 ve 58 iş sayılarını buradan hesaplar;
// kuralın yazılı hali docs/kurallar/is-sayim-kurali.md'de.
//
// Özet:
//   Aktif sprintin güncel kapsamındaki her US kartı bir kez sayılır.
//   CLOSED = tamamlanan, diğer bütün durumlar = bekleyen.
//   Sorumlusu veya tarihi eksik kartlar da sayılır.
//   Alt görevler, AC'ler ve engeller ayrıca sayılmaz.

export type KartTuru = "us" | "alt_gorev";

export interface IsKarti {
  id: string;
  tur: KartTuru;
  /** ClickUp durumu; büyük/küçük harf fark etmez. */
  durum: string;
  /** Silinen kart sayılmaz. */
  silindi?: boolean;
}

export interface IsSayisi {
  tamamlanan: number;
  bekleyen: number;
  toplam: number;
}

const TAMAMLANAN_DURUM = "closed";

/** Kartın durumu tamamlanan sayılıyor mu? */
export function tamamlandiMi(durum: string): boolean {
  return durum.trim().toLowerCase() === TAMAMLANAN_DURUM;
}

/**
 * Aktif sprintin güncel kapsamındaki kartlardan iş sayısını çıkarır.
 * Aynı kimlikli kart birden çok gelirse bir kez, son gelen durumuyla sayılır.
 */
export function isSay(kartlar: readonly IsKarti[]): IsSayisi {
  const usKartlari = new Map<string, IsKarti>();
  for (const kart of kartlar) {
    if (kart.tur !== "us") continue;
    usKartlari.set(kart.id, kart);
  }

  let tamamlanan = 0;
  let bekleyen = 0;
  for (const kart of usKartlari.values()) {
    if (kart.silindi) continue;
    if (tamamlandiMi(kart.durum)) tamamlanan++;
    else bekleyen++;
  }

  return { tamamlanan, bekleyen, toplam: tamamlanan + bekleyen };
}
