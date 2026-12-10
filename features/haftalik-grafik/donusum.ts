import {
  type Etkinlik,
  type EtkinlikKaydi,
  type EtkinlikKatilimcisi,
  type Gun,
} from "@/lib/devam";
import type { HaftalikDevamGirdisi } from "@/lib/haftalik-devam";

// Ortak Veri ve Dijital Günlük satırlarını haftalık grafiğin girdisine çevirir
// (veri.ts okur, bu dosya çevirir; çeviri test edilebilsin diye ayrı).

/** Ekip üyeliğinde katılımcıyı gösteren rol (ortak.squad_members.member_role). */
export const UYE_ROLU = "uye";

export interface HamVeri {
  /** ortak.iterations: program dönemleri. */
  programlar: readonly { id: number; starts_on: string; ends_on: string }[];
  /** ortak.events: program takvimi. */
  olaylar: readonly {
    id: number | string;
    iteration_id: number | null;
    starts_at: string;
  }[];
  /** ortak.squad_members ("uye" rolü). */
  uyelikler: readonly {
    user_id: string;
    member_role: string;
    joined_on: string;
    left_on: string | null;
  }[];
}

export interface GunlukKatilimi {
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
}

/**
 * Bugünkü program: bugünü kapsayan dönem; yoksa bugünden önce başlamış en son
 * dönem; o da yoksa null. Başlangıcı aynı olanlarda bitişi geç olan, o da
 * aynıysa kimliği büyük olan seçilir (seed ile gerçek takvim üst üste
 * bindiğinde gerçek takvim; lib/program-secimi.ts ile aynı kural).
 */
export function guncelProgram<P extends HamVeri["programlar"][number]>(
  programlar: readonly P[],
  bugun: Gun,
): P | null {
  const sirali = [...programlar].sort(
    (a, b) =>
      b.starts_on.localeCompare(a.starts_on) ||
      b.ends_on.localeCompare(a.ends_on) ||
      b.id - a.id,
  );
  return (
    sirali.find((p) => p.starts_on <= bugun && bugun <= p.ends_on) ??
    sirali.find((p) => p.starts_on <= bugun) ??
    null
  );
}

/**
 * Grafiğin girdisi; program yoksa null.
 *   - Program başlangıcı dönemin ilk günü (ortak.iterations.starts_on).
 *   - Sayılan etkinlikler bu programın takviminde olanlar (ortak.events).
 *   - Katılımcılar "uye" rolünde bugün geçerli bir üyeliği olan kişiler.
 *     Programa başlama tarihi kişinin bütün üyeliklerindeki en erken
 *     joined_on'u (katılımcı listesi T-21.1 ile aynı; ekip değiştirmek önceki
 *     etkinlikleri devamsız yapmaz).
 */
export function grafikGirdisiniKur(
  ham: HamVeri,
  katilim: GunlukKatilimi,
  bugun: Gun,
): HaftalikDevamGirdisi | null {
  const program = guncelProgram(ham.programlar, bugun);
  if (program === null) return null;

  const olayKimlikleri = new Set(
    ham.olaylar
      .filter((o) => o.iteration_id === program.id)
      .map((o) => String(o.id)),
  );

  const baslangiclar = new Map<string, Gun>();
  const gecerliOlanlar = new Set<string>();
  for (const u of ham.uyelikler) {
    if (u.member_role !== UYE_ROLU) continue;
    if (u.left_on === null || u.left_on > bugun) gecerliOlanlar.add(u.user_id);
    const onceki = baslangiclar.get(u.user_id);
    if (onceki === undefined || u.joined_on < onceki) {
      baslangiclar.set(u.user_id, u.joined_on);
    }
  }
  const katilimcilar: EtkinlikKatilimcisi[] = [...baslangiclar]
    .filter(([id]) => gecerliOlanlar.has(id))
    .map(([id, baslangic]) => ({ id, aktif: true, baslangic }));

  return {
    programBaslangic: program.starts_on,
    bugun,
    katilimcilar,
    etkinlikler: katilim.etkinlikler.filter((e) => olayKimlikleri.has(e.id)),
    kayitlar: katilim.kayitlar,
  };
}
