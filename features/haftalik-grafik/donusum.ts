import {
  type Etkinlik,
  type EtkinlikKaydi,
  type EtkinlikKatilimcisi,
  type Gun,
} from "@/lib/devam";
import type { SprintDevamGirdisi } from "@/lib/sprint-devam";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";
import type { DevamSayilari } from "@/lib/devam-sayilari";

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
  /** ortak.sprints: sprint takvimi (T-34.1). Verilmezse sprint yok. */
  sprintler?: readonly {
    id: number;
    name: string;
    iteration_id: number;
    starts_on: string;
    ends_on: string;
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
  /** Devam sayıları divizyon-veri'den (lib/devam-sayilari.ts); varsa kayitlar kullanılmaz. */
  sayilar?: DevamSayilari;
}

/**
 * Grafiğin girdisi; program yoksa null.
 *   - Dönem programın tamamıdır: bugünkü iterasyon ve ona bitişik
 *     iterasyonlar (programKapsami, T-1.1). Program başlangıcı zincirin ilk
 *     günü; sayılan etkinlikler zincirin takviminde olanlar (ortak.events).
 *   - Katılımcılar "uye" rolünde bugün geçerli bir üyeliği olan kişiler.
 *     Programa başlama tarihi kişinin bütün üyeliklerindeki en erken
 *     joined_on'u (katılımcı listesi T-21.1 ile aynı; ekip değiştirmek önceki
 *     etkinlikleri devamsız yapmaz).
 *   - Sprintler (T-34.1) program kapsamındaki iterasyonlara bağlı
 *     ortak.sprints satırlarıdır; tarihleri olduğu gibi kullanılır.
 */
export function grafikGirdisiniKur(
  ham: HamVeri,
  katilim: GunlukKatilimi,
  bugun: Gun,
): SprintDevamGirdisi | null {
  const kapsam = programKapsami(ham.programlar.map(iterasyondanProgram), bugun);
  if (kapsam === null) return null;

  const olayKimlikleri = programEtkinlikleri(kapsam, ham.olaylar);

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
    programBaslangic: kapsam.baslangic,
    bugun,
    katilimcilar,
    etkinlikler: katilim.etkinlikler.filter((e) => olayKimlikleri.has(e.id)),
    kayitlar: katilim.kayitlar,
    sayilar: katilim.sayilar,
    sprintler: (ham.sprintler ?? [])
      .filter((sp) => kapsam.kimlikler.has(sp.iteration_id))
      .map((sp) => ({
        id: sp.id,
        ad: sp.name,
        baslangic: sp.starts_on,
        bitis: sp.ends_on,
      })),
  };
}
