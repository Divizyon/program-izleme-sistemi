import {
  aralikDevami,
  ekipHaftalikDevam,
  type EkipHaftalikGirdisi,
} from "@/lib/ekip-haftalik-devam";
import {
  ekipProgrami,
  programlaraAyir,
  type GelisimProgrami,
} from "@/lib/gelisim-programi";
import { formatKisaGun } from "@/lib/tarih";

import { ekipKisaltmasi } from "./metinler";

// Ana sayfa · "Programın etkinlik katılımı" kartlarının modeli
// (Divizyon Dashboard V1, z8r3fedvdh). Haftalık değerler Ekiplerin haftalık
// devam karşılaştırmasının (T-32.1) hesabından; sprint değerleri aynı hesabın
// sprint aralıklarıyla çalışmasıdır. Program ortalaması: ekiplerdeki bütün
// katılımcıların toplu devamı (ekip oranlarının ortalaması değil).

export interface KatilimSerisi {
  etiketler: string[];
  /** Son nokta henüz bitmemiş hafta/sprint mi. */
  sonDevamEdiyor: boolean;
  program: (number | null)[];
  ekipler: {
    id: string;
    ad: string;
    kisa: string;
    oranlar: (number | null)[];
  }[];
}

export interface EkipKatilimiModeli {
  hafta: KatilimSerisi;
  sprint: KatilimSerisi;
}

export interface SprintAraligi {
  ad: string;
  baslangic: string;
  bitis: string;
}

export function ekipKatilimiModeli(
  girdi: EkipHaftalikGirdisi,
): EkipKatilimiModeli {
  const sprintler: readonly SprintAraligi[] = girdi.sprintler ?? [];
  const haftalik = ekipHaftalikDevam(girdi);
  const haftalar = haftalik[0]?.noktalar ?? [];
  const ekipKimlikleri = new Set(haftalik.map((e) => e.id));
  // Program ortalaması yalnız gösterilen (aktif) ekiplerin üyeleriyle.
  const uyeler = girdi.uyelikler.filter((u) => ekipKimlikleri.has(u.ekipId));

  const baslamis = [...sprintler]
    .filter((s) => s.baslangic <= girdi.bugun)
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic));
  const oranlar = (u: typeof uyeler, araliklar: readonly SprintAraligi[]) =>
    aralikDevami(girdi, u, araliklar).map((n) => n.oran);

  return {
    hafta: {
      etiketler: haftalar.map((h) => formatKisaGun(h.baslangic)),
      sonDevamEdiyor: haftalar.at(-1)?.devamEdiyor ?? false,
      program: aralikDevami(girdi, uyeler, haftalar).map((n) => n.oran),
      ekipler: haftalik.map((e) => ({
        id: e.id,
        ad: e.ad,
        kisa: ekipKisaltmasi(e.ad),
        oranlar: e.noktalar.map((n) => n.oran),
      })),
    },
    sprint: {
      etiketler: baslamis.map((s) => s.ad),
      sonDevamEdiyor: (baslamis.at(-1)?.bitis ?? "") >= girdi.bugun,
      program: oranlar(uyeler, baslamis),
      ekipler: haftalik.map((e) => ({
        id: e.id,
        ad: e.ad,
        kisa: ekipKisaltmasi(e.ad),
        oranlar: oranlar(
          girdi.uyelikler.filter((u) => u.ekipId === e.id),
          baslamis,
        ),
      })),
    },
  };
}

/**
 * Her programın kendi ekipleriyle modeli; ortalama da o programındır.
 * Animasyon ve Yeni Medya'yı EkipKatilimiKarti örnek veriyle doldurur.
 */
export function programKatilimModelleri(
  girdi: EkipHaftalikGirdisi,
  programi: (ekipId: string) => GelisimProgrami = ekipProgrami,
): Record<GelisimProgrami, EkipKatilimiModeli> {
  return programlaraAyir((p) =>
    ekipKatilimiModeli({
      ...girdi,
      ekipler: girdi.ekipler.filter((e) => programi(e.id) === p),
      uyelikler: girdi.uyelikler.filter((u) => programi(u.ekipId) === p),
    }),
  );
}
