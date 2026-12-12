import type { Gun } from "@/lib/devam";
import type { GirdiSayisi } from "@/lib/gunluk-aktiflik";

// Katılımcı detayında Dijital Günlük aktifliği (E4-T02 · US-4). Saf: girdi
// sayıları T-2.4 okumasından hazır gelir (silinmemiş girdiler, program günü
// olsun olmasın); burada yalnızca gün listesi ve "7/10" sayısı kurulur.
// Girdilerin saati ve içeriği hiç gelmez.

export interface AktiflikGunSatiri {
  gun: Gun;
  /** false: gün ortak program takviminde yok ("Program dışı"). */
  programGunu: boolean;
  girdiSayisi: number;
}

export interface KatilimciAktifligi {
  /** Programa başladığı günden bugüne kayıt bıraktığı program günü. */
  kayitliGun: number;
  /** Programa başladığı günden bugüne gerçekleşmiş program günü. */
  toplamGun: number;
  /** Eskiden yeniye: gerçekleşmiş program günleri ve girdisi olan program dışı günler. */
  satirlar: AktiflikGunSatiri[];
}

export interface KatilimciAktifligiGirdisi {
  programGunleri: readonly Gun[];
  bugun: Gun;
  programaBaslangic: Gun;
  /** Yalnızca bu katılımcının girdi sayıları. */
  girdiler: readonly GirdiSayisi[];
}

export function katilimciAktifliginiKur({
  programGunleri,
  bugun,
  programaBaslangic,
  girdiler,
}: KatilimciAktifligiGirdisi): KatilimciAktifligi {
  const programGunuMu = new Set(programGunleri);
  const sayilar = new Map<Gun, number>();
  for (const g of girdiler) {
    sayilar.set(g.gun, (sayilar.get(g.gun) ?? 0) + g.girdiSayisi);
  }

  const gunler = [...programGunuMu]
    .filter((g) => g >= programaBaslangic && g <= bugun)
    .sort();
  const satirlar: AktiflikGunSatiri[] = gunler.map((gun) => ({
    gun,
    programGunu: true,
    girdiSayisi: sayilar.get(gun) ?? 0,
  }));
  // Program dışı gün yalnızca girdisi varsa görünür; sayıya ve orana girmez.
  for (const [gun, girdiSayisi] of sayilar) {
    if (!programGunuMu.has(gun) && girdiSayisi > 0) {
      satirlar.push({ gun, programGunu: false, girdiSayisi });
    }
  }
  satirlar.sort((a, b) => a.gun.localeCompare(b.gun));

  return {
    kayitliGun: gunler.filter((g) => (sayilar.get(g) ?? 0) > 0).length,
    toplamGun: gunler.length,
    satirlar,
  };
}
