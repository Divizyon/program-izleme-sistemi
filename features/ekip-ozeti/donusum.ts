import type { EtkinlikDevamGirdisi } from "@/lib/devam";
import {
  ekipKatilimcilari,
  MENTOR_ROLU,
  uyelikGecerli,
  type EkipUyeligi,
} from "@/lib/ekip-devam-girdisi";

import type { EkipOzetiGirdisi, OzetEkibi } from "./ozet";

// Ortak Veri ve Dijital Günlük satırlarını ekip özetinin girdisine çevirir
// (veri.ts okur, bu dosya çevirir; çeviri test edilebilsin diye ayrı).
// Devam girdisi ve katılımcı eşlemesi lib/ekip-devam-girdisi.ts'te (Program
// İlerlemesi de kullanır); ekranın dosyaları ./donusum'dan almaya devam etsin
// diye buradan da dışa verilir.
export { devamGirdisiniKur, MENTOR_ROLU } from "@/lib/ekip-devam-girdisi";

export interface HamVeri {
  /** ortak.squads */
  squadlar: readonly { id: number; name: string }[];
  /** ortak.squad_members */
  uyelikler: readonly EkipUyeligi[];
  /** ortak.users: yalnızca mentorların adı için. */
  kullanicilar: readonly { id: string; name: string; surname: string }[];
}

export function girdiyiKur(
  ham: HamVeri,
  devam: EtkinlikDevamGirdisi,
): EkipOzetiGirdisi {
  const adlar = new Map(
    ham.kullanicilar.map((k) => [k.id, `${k.name} ${k.surname}`.trim()]),
  );
  const katilimcilar = ekipKatilimcilari(ham.uyelikler, devam.bugun);

  const mentorler = new Map<number, string[]>();
  for (const u of ham.uyelikler) {
    if (u.member_role !== MENTOR_ROLU || !uyelikGecerli(u, devam.bugun)) {
      continue;
    }
    const ad = adlar.get(u.user_id);
    if (!ad) continue;
    const liste = mentorler.get(u.squad_id);
    if (liste) liste.push(ad);
    else mentorler.set(u.squad_id, [ad]);
  }

  return {
    ekipler: ham.squadlar.map((s): OzetEkibi => ({
      id: String(s.id),
      ad: s.name,
      mentorler: mentorler.get(s.id) ?? [],
      katilimcilar: katilimcilar.get(s.id) ?? [],
    })),
    devam,
  };
}
