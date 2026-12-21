import type { Etkinlik, EtkinlikKaydi, Gun } from "@/lib/devam";
import type { EkipHaftalikGirdisi } from "@/lib/ekip-haftalik-devam";
import {
  iterasyondanProgram,
  programEtkinlikleri,
  programKapsami,
} from "@/lib/program-secimi";
import type { DevamSayilari } from "@/lib/devam-sayilari";

// Ortak Veri ve Dijital Günlük satırlarını ekip karşılaştırmasının girdisine
// çevirir (veri.ts okur, bu dosya çevirir; çeviri test edilebilsin diye ayrı).

/** Ekip üyeliğinde katılımcıyı gösteren rol (ortak.squad_members.member_role). */
export const UYE_ROLU = "uye";

export interface HamVeri {
  /** ortak.iterations: program dönemleri. */
  programlar: readonly {
    id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[];
  /** ortak.events: program takvimi. */
  olaylar: readonly {
    id: number | string;
    iteration_id: number | null;
    starts_at: string;
  }[];
  /** ortak.squads: ekipler. Yeni eklenen ekip buradan gelir. */
  ekipler: readonly { id: number; name: string }[];
  /** ortak.squad_members. */
  uyelikler: readonly {
    squad_id: number;
    user_id: string;
    member_role: string;
    joined_on: string;
    left_on: string | null;
  }[];
  /** ortak.sprints; verilirse yalnız programın iterasyonlarındakiler döner. */
  sprintler?: readonly {
    name: string;
    iteration_id: number;
    starts_on: string;
    ends_on: string;
  }[];
}

export interface GunlukKatilimi {
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
  /** Devam sayıları divizyon-veri'den (lib/devam-sayilari.ts); varsa kayitlar kullanılmaz. */
  sayilar?: DevamSayilari;
}

/**
 * Karşılaştırmanın girdisi; program yoksa null.
 *   - Dönem programın tamamıdır: bugünkü iterasyon ve ona bitişik
 *     iterasyonlar (lib/program-secimi.ts · programKapsami, T-1.1; haftalık
 *     grafikle aynı). Program başlangıcı zincirin ilk günüdür.
 *   - Sayılan etkinlikler zincirdeki iterasyonların takviminde olanlar
 *     (ortak.events).
 *   - Üyelikler yalnızca "uye" rolü; mentorlar sayılmaz. Her üyelik giriş ve
 *     çıkış günüyle gider; katılımcı etkinliğin gününde hangi ekipteyse orada
 *     sayılır (lib/ekip-haftalik-devam.ts).
 */
export function karsilastirmaGirdisiniKur(
  ham: HamVeri,
  katilim: GunlukKatilimi,
  bugun: Gun,
): EkipHaftalikGirdisi | null {
  const kapsam = programKapsami(ham.programlar.map(iterasyondanProgram), bugun);
  if (kapsam === null) return null;
  const olayKimlikleri = programEtkinlikleri(kapsam, ham.olaylar);

  return {
    programBaslangic: kapsam.baslangic,
    bugun,
    ekipler: ham.ekipler.map((e) => ({ id: String(e.id), ad: e.name })),
    uyelikler: ham.uyelikler
      .filter((u) => u.member_role === UYE_ROLU)
      .map((u) => ({
        ekipId: String(u.squad_id),
        katilimciId: u.user_id,
        giris: u.joined_on,
        cikis: u.left_on,
      })),
    etkinlikler: katilim.etkinlikler.filter((e) => olayKimlikleri.has(e.id)),
    kayitlar: katilim.kayitlar,
    sayilar: katilim.sayilar,
    // Başka iterasyonların (ör. 360 Demo) sprintleri girmez.
    sprintler: (ham.sprintler ?? [])
      .filter((s) => kapsam.kimlikler.has(s.iteration_id))
      .map((s) => ({ ad: s.name, baslangic: s.starts_on, bitis: s.ends_on })),
  };
}
