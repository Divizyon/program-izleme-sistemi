import type { EtkinlikDevamGirdisi, Gun } from "@/lib/devam";
import type { KatilimOkumaSonucu } from "@/lib/gunluk-katilim";

import type { EkipOzetiGirdisi, OzetEkibi } from "./ozet";

// Ortak Veri ve Dijital Günlük satırlarını ekip özetinin girdisine çevirir
// (veri.ts okur, bu dosya çevirir; çeviri test edilebilsin diye ayrı).

/**
 * Dijital Günlük okumasını (gunlukKatiliminiOku, T-1.1) devam hesabının
 * girdisine çevirir. Ekrana yalnızca ekip düzeyinde sonuç gider; kişi düzeyi
 * satırlar burada bırakılır.
 *   - tamam: etkinlikler ve kayıtlar olduğu gibi. Kişi → ekip eşlemesi ayrıca
 *     yapılmaz: görünümde squad_id yok; kayıtlar katılımcı kimliğiyle
 *     ortak.squad_members'tan kurulan ekip üyelerine ekip hesabında eşlenir
 *     (lib/devam.ts · ekipEtkinlikDevami).
 *   - gorunum_yok (görünüm dev'de henüz yok) ve yetkisiz (katılım okuma izni
 *     yok): etkinlik yok sayılır; tablo ekiplerle görünür, oranlar "—".
 *   - hata: null; ekran "Devam verisi okunamadı" der.
 * programEtkinlikleri verilirse yalnızca onlar sayılır: dönem programın
 * tamamıdır (bitişik iterasyon zinciri, lib/program-secimi.ts ·
 * programKapsami, T-1.1); seed iterasyonlarının ve iterasyonsuz etkinlikler
 * sayılmaz.
 */
export function devamGirdisiniKur(
  katilim: KatilimOkumaSonucu,
  bugun: Gun,
  programEtkinlikleri?: ReadonlySet<string>,
): EtkinlikDevamGirdisi | null {
  switch (katilim.durum) {
    case "tamam":
      return {
        etkinlikler: programEtkinlikleri
          ? katilim.etkinlikler.filter((e) => programEtkinlikleri.has(e.id))
          : katilim.etkinlikler,
        kayitlar: katilim.kayitlar,
        bugun,
      };
    case "gorunum_yok":
    case "yetkisiz":
      return { etkinlikler: [], kayitlar: [], bugun };
    case "hata":
      return null;
  }
}

/** Ekip üyeliğinde mentoru gösteren rol. */
export const MENTOR_ROLU = "mentor";

export interface HamVeri {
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
  /** ortak.users: yalnızca mentorların adı için. */
  kullanicilar: readonly { id: string; name: string; surname: string }[];
}

/**
 * Üyelik bugün geçerli mi? Ekipten ayrılmış (left_on bugün ya da önce) üye
 * ekipte sayılmaz.
 */
function gecerli(uyelik: HamVeri["uyelikler"][number], bugun: Gun): boolean {
  return uyelik.left_on === null || uyelik.left_on > bugun;
}

export function girdiyiKur(
  ham: HamVeri,
  devam: EtkinlikDevamGirdisi,
): EkipOzetiGirdisi {
  const adlar = new Map(
    ham.kullanicilar.map((k) => [k.id, `${k.name} ${k.surname}`.trim()]),
  );

  const ekipler = new Map<number, OzetEkibi & { mentorler: string[] }>();
  const katilimcilar = new Map<number, Map<string, Gun>>();
  for (const s of ham.squadlar) {
    ekipler.set(s.id, {
      id: String(s.id),
      ad: s.name,
      mentorler: [],
      katilimcilar: [],
    });
    katilimcilar.set(s.id, new Map());
  }

  for (const u of ham.uyelikler) {
    const ekip = ekipler.get(u.squad_id);
    if (!ekip || !gecerli(u, devam.bugun)) continue;
    if (u.member_role === MENTOR_ROLU) {
      const ad = adlar.get(u.user_id);
      if (ad) ekip.mentorler.push(ad);
      continue;
    }
    // Aynı katılımcı iki kez gelirse en erken başlangıç tutulur.
    const harita = katilimcilar.get(u.squad_id)!;
    const onceki = harita.get(u.user_id);
    if (onceki === undefined || u.joined_on < onceki) {
      harita.set(u.user_id, u.joined_on);
    }
  }

  return {
    ekipler: [...ekipler.entries()].map(([id, ekip]) => ({
      ...ekip,
      katilimcilar: [...katilimcilar.get(id)!.entries()].map(
        ([katilimciId, baslangic]) => ({ id: katilimciId, baslangic }),
      ),
    })),
    devam,
  };
}
