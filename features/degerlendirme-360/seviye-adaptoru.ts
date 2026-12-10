import type { SeviyeSonucu, SeviyeTanimi } from "@/lib/seviye-degisimi";

// T-3.3 okumasından T-3.4'ün seviye ve puan karşılaştırmasına (lib/seviye-
// degisimi.ts) adaptör. PO kararı (10 Aralık 01:26): yalnızca yetkinlik,
// değerlendirme türü, kaynak, rol ve yetkinlik tanımı aynı olan sonuçlar
// karşılaştırılır; seviyeler değerlendirici rolüne göre ayrıdır.
//
// Rol ve tanım dv#203 ile geldi: rater_role ('combined' birleşik seviye) ve
// competency_definition_key (dönem soru setinin yetkinlik parmak izi). Bir
// satırda alan boşsa adaptör sonuç üretmez, "360 bekleniyor" döner.

export const BEKLENIYOR_360 = "360 bekleniyor";

export type KarsilastirmaAlani = "tur" | "rol" | "tanim";

export const ALAN_ADLARI: Record<KarsilastirmaAlani, string> = {
  tur: "değerlendirme türü",
  rol: "değerlendirici rolü",
  tanim: "yetkinlik tanımı",
};

/** Bir seviye sonucunun karşılaştırma için gereken alanları. */
export interface AdaptorSatiri {
  sprintId: string | null;
  katilimciId: string | null;
  yetkinlik: string | null;
  tur: string | null;
  kaynak: string;
  rol: string | null;
  tanim: string | null;
  seviye: string | null;
  puan: number | null;
}

export type AdaptorSonucu =
  | { durum: "tamam"; sonuclar: SeviyeSonucu[] }
  | { durum: "bekleniyor"; metin: string; eksikAlanlar: KarsilastirmaAlani[] };

/** pizle_360_v1 seviye satırının ilgili kolonları. */
export interface SonucKaynagi {
  sprint_id?: number | string;
  participant_id?: string;
  competency_id?: string | number;
  competency_name?: string;
  competency_type?: string;
  period_source: string;
  indicator: string;
  level_label?: string;
  competency_score?: number;
  /** dv#203: 'combined' (birleşik) ya da rol; boşsa 360 bekleniyor. */
  rater_role?: string;
  /** dv#203: dönemin soru setinden yetkinlik tanımı parmak izi. */
  competency_definition_key?: string;
}

export function sonucSatirindan(veri: SonucKaynagi): AdaptorSatiri | null {
  if (veri.indicator !== "level") return null;
  return {
    sprintId: veri.sprint_id === undefined ? null : String(veri.sprint_id),
    katilimciId: veri.participant_id ?? null,
    yetkinlik:
      veri.competency_id !== undefined
        ? String(veri.competency_id)
        : (veri.competency_name ?? null),
    tur: veri.competency_type ?? null,
    kaynak: veri.period_source,
    rol: veri.rater_role ?? null,
    tanim: veri.competency_definition_key ?? null,
    seviye: veri.level_label ?? null,
    puan: veri.competency_score ?? null,
  };
}

/**
 * Kişi düzeyi seviye satırlarını T-3.4'ün girdisine çevirir. Sprinti,
 * katılımcısı ya da yetkinliği olmayan satır (ekip düzeyi) girmez.
 */
export function seviyeSonuclarinaCevir(
  satirlar: readonly AdaptorSatiri[],
): AdaptorSonucu {
  const kisisel = satirlar.filter(
    (s) =>
      s.sprintId !== null && s.katilimciId !== null && s.yetkinlik !== null,
  );
  const eksik = new Set<KarsilastirmaAlani>();
  for (const s of kisisel) {
    if (s.tur === null) eksik.add("tur");
    if (s.rol === null) eksik.add("rol");
    if (s.tanim === null) eksik.add("tanim");
  }
  if (eksik.size > 0) {
    const eksikAlanlar = (["tur", "rol", "tanim"] as const).filter((a) =>
      eksik.has(a),
    );
    return {
      durum: "bekleniyor",
      metin: `${BEKLENIYOR_360}: ${eksikAlanlar.map((a) => ALAN_ADLARI[a]).join(", ")}`,
      eksikAlanlar,
    };
  }
  return {
    durum: "tamam",
    sonuclar: kisisel.map((s) => ({
      sprintId: s.sprintId as string,
      katilimciId: s.katilimciId as string,
      yetkinlik: s.yetkinlik as string,
      tur: s.tur as string,
      kaynak: s.kaynak,
      rol: s.rol as string,
      tanim: s.tanim as string,
      seviye: s.seviye,
      puan: s.puan,
    })),
  };
}

/** pizle_360_seviye_v1 satırlarından dönem → seviye listesi. */
export function seviyeTanimlari(
  seviyeler: readonly {
    period_id: string;
    level_label: string;
    level_rank: number;
  }[],
): Map<string, SeviyeTanimi[]> {
  const harita = new Map<string, SeviyeTanimi[]>();
  for (const s of seviyeler) {
    const liste = harita.get(s.period_id) ?? [];
    liste.push({ etiket: s.level_label, sira: s.level_rank });
    harita.set(s.period_id, liste);
  }
  for (const liste of harita.values()) liste.sort((a, b) => a.sira - b.sira);
  return harita;
}
