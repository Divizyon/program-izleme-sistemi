import type { SprintAraligi } from "@/lib/aktif-sprint";
import {
  istanbulGunu,
  type Etkinlik,
  type EtkinlikKaydi,
  type Gun,
} from "@/lib/devam";

import type { MentorUyeligi } from "@/features/kritik-devamsizlik/kritik";

import type { ListeGirdisi, ListeKatilimcisi } from "./liste";

// Ortak Veri ve Dijital Günlük satırlarını katılımcı listesinin girdisine
// çevirir (veri.ts okur, bu dosya çevirir; çeviri test edilebilsin diye ayrı).

/** Ekip üyeliğinde katılımcıyı gösteren rol (ortak.squad_members.member_role). */
export const UYE_ROLU = "uye";

/** Ekip üyeliğinde mentoru gösteren rol (T-27.1, mentor sütunu). */
export const MENTOR_ROLU = "mentor";

/** Listede rol sütununda görünen ad. */
const ROL_ADLARI: Record<string, string> = { uye: "Üye" };

export interface HamVeri {
  /** ortak.iterations: program dönemleri. */
  programlar: readonly {
    id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[];
  /** ortak.sprints */
  sprintler: readonly {
    iteration_id: number;
    starts_on: string;
    ends_on: string;
  }[];
  /** ortak.events: program takvimi. */
  olaylar: readonly {
    id: number | string;
    iteration_id: number | null;
    starts_at: string;
  }[];
  /** ortak.squads */
  squadlar: readonly { id: number; name: string }[];
  /** ortak.squad_members */
  uyelikler: readonly {
    squad_id: number;
    user_id: string;
    member_role: string;
    joined_on: string;
    left_on: string | null;
  }[];
  /** ortak.users: üyelerin adı ve hesabın açık olup olmadığı. */
  kullanicilar: readonly {
    id: string;
    name: string;
    surname: string;
    is_active: boolean;
  }[];
}

/** Günlük'ten okunan etkinlik ve kayıtlar (gunlukKatiliminiOku, T-1.1). */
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

/** Üyelik bugün geçerli mi? Ayrılış günü ve sonrası geçersiz. */
function gecerli(u: HamVeri["uyelikler"][number], bugun: Gun): boolean {
  return u.left_on === null || u.left_on > bugun;
}

/**
 * Listenin girdisi. Program yoksa null (ekran "veri yok" der).
 *   - Program günleri ve etkinlikler bugünkü programın takviminden; Günlük'ten
 *     gelen ama bu programa ait olmayan etkinlikler sayılmaz.
 *   - Katılımcılar ekiplerin "uye" rolündeki üyeleri. Aynı kişi birden çok
 *     üyelikte görünürse (ekip değiştirdiyse) ekibi bugün geçerli olan, o da
 *     yoksa en erken başlayan üyelikten alınır. Programa başlama tarihi
 *     kişinin bütün üyeliklerindeki en erken joined_on'dur; ekip değiştirmek
 *     önceki etkinlikleri devamsız yapmaz.
 *   - Aktif: hesap açık (users.is_active) ve üyelik bugün geçerli.
 *   - Mentorlar: ekiplerin "mentor" rolündeki üyelikleri (T-27.1); bugün
 *     ekipte olanlar kritik.ts · ekipMentorlari ile seçilir.
 */
export function listeGirdisiniKur(
  ham: HamVeri,
  katilim: GunlukKatilimi,
  bugun: Gun,
): ListeGirdisi | null {
  const program = guncelProgram(ham.programlar, bugun);
  if (program === null) return null;

  const programOlaylari = ham.olaylar.filter(
    (o) => o.iteration_id === program.id,
  );
  const olayKimlikleri = new Set(programOlaylari.map((o) => String(o.id)));
  const programGunleri = [
    ...new Set(programOlaylari.map((o) => istanbulGunu(new Date(o.starts_at)))),
  ].sort();

  const sprintler: SprintAraligi[] = ham.sprintler
    .filter((s) => s.iteration_id === program.id)
    .map((s) => ({ baslangic: s.starts_on, bitis: s.ends_on }));

  const ekipAdlari = new Map(ham.squadlar.map((s) => [s.id, s.name]));
  const kullanicilar = new Map(ham.kullanicilar.map((k) => [k.id, k]));

  const secilen = new Map<string, HamVeri["uyelikler"][number]>();
  const ilkBaslangic = new Map<string, Gun>();
  for (const u of ham.uyelikler) {
    if (u.member_role !== UYE_ROLU || !kullanicilar.has(u.user_id)) continue;
    const ilk = ilkBaslangic.get(u.user_id);
    if (ilk === undefined || u.joined_on < ilk) {
      ilkBaslangic.set(u.user_id, u.joined_on);
    }
    const onceki = secilen.get(u.user_id);
    const dahaIyi =
      onceki === undefined ||
      (gecerli(u, bugun) && !gecerli(onceki, bugun)) ||
      (gecerli(u, bugun) === gecerli(onceki, bugun) &&
        u.joined_on < onceki.joined_on);
    if (dahaIyi) secilen.set(u.user_id, u);
  }

  const katilimcilar: ListeKatilimcisi[] = [...secilen.values()].map((u) => {
    const k = kullanicilar.get(u.user_id)!;
    return {
      id: u.user_id,
      ad: `${k.name} ${k.surname}`.trim(),
      rol: ROL_ADLARI[u.member_role] ?? u.member_role,
      ekip: ekipAdlari.get(u.squad_id) ?? null,
      ekipId: String(u.squad_id),
      baslangic: ilkBaslangic.get(u.user_id)!,
      aktif: k.is_active && gecerli(u, bugun),
    };
  });

  const mentorlar: MentorUyeligi[] = ham.uyelikler
    .filter((u) => u.member_role === MENTOR_ROLU && kullanicilar.has(u.user_id))
    .map((u) => {
      const k = kullanicilar.get(u.user_id)!;
      return {
        ekipId: String(u.squad_id),
        ad: `${k.name} ${k.surname}`.trim(),
        baslangic: u.joined_on,
        bitis: u.left_on,
      };
    });

  return {
    katilimcilar,
    mentorlar,
    programGunleri,
    etkinlikler: katilim.etkinlikler.filter((e) => olayKimlikleri.has(e.id)),
    kayitlar: katilim.kayitlar,
    bugun,
    sprintler,
  };
}
