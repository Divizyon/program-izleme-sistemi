import { bireyselEtkinlikDevami, type Gun } from "@/lib/devam";
import type { OrtakSprint } from "@/lib/sprint-devam";

import { katilimciListesi, type ListeGirdisi } from "./liste";

// Katılımcı listesi V1 (z8r3fedvdk; tasarım: Program İzleme navigasyonu ·
// Katılımcı listesi). Kişi başına satır ve 2–4 kişi karşılaştırması.
//
//   - Etkinlik katılımı: katılımcı devam listesinin oranı (katilimciListesi,
//     T-21.1), yeniden hesap yok.
//   - Sprint devamı: sprintin program günlerinde bireysel devam
//     (bireyselEtkinlikDevami); program_gunu türü yoksa sprintin bütün
//     etkinlikleri. Sprintler ortak.sprints'ten, başlamış olanlar.
//   - Sprint durumu (Tam / Kısmen / Katılmadı) SPRINT_ESIKLERI'nden.
//   - Ortalama devam: oranı olan sprintlerin ortalaması.
//   - Aktiflik: Günlük'e yazdığı program günü ÷ başladığından bugüne program
//     günü (Dijital Günlük aktifliği, kişi başına). PO'ya açık nokta.
//   - Task ve ilerleme: ClickUp'ta atanan kişi saklanmıyor → veri yok.

/** Sprint durumunun eşikleri (yüzde): ≥ tam → Tam, > kismen → Kısmen. */
export const SPRINT_ESIKLERI = { tam: 80, kismen: 0 } as const;

export type SprintDurumu = "tam" | "kismen" | "katilmadi" | "veri_yok";

export function sprintDurumu(oran: number | null): SprintDurumu {
  if (oran === null) return "veri_yok";
  if (oran >= SPRINT_ESIKLERI.tam) return "tam";
  if (oran > SPRINT_ESIKLERI.kismen) return "kismen";
  return "katilmadi";
}

export interface KisiSprinti {
  ad: string;
  /** 0–100; sprintte sayılan program günü yoksa null. */
  oran: number | null;
  durum: SprintDurumu;
}

export interface TumListeKisisi {
  id: string;
  ad: string;
  ekip: string | null;
  etkinlikOrani: number | null;
  /** 0–100; Günlük aktifliği okunamadıysa ya da program günü yoksa null. */
  aktiflik: number | null;
  sprintler: KisiSprinti[];
  /** Tam ya da Kısmen katıldığı sprint sayısı. */
  katildigiSprint: number;
  ortalamaDevam: number | null;
}

export interface TumListeModeli {
  sprintAdlari: string[];
  ekipler: string[];
  kisiler: TumListeKisisi[];
}

/** Program günü mü: etkinliğin Günlük türü program_gunu. Tür yoksa null. */
function programGunuMu(e: object): boolean | null {
  return "tur" in e ? e.tur === "program_gunu" : null;
}

function baslamisSprintler(
  sprintler: readonly OrtakSprint[],
  bugun: Gun,
): OrtakSprint[] {
  return sprintler
    .filter((s) => s.baslangic <= bugun)
    .toSorted((a, b) => a.baslangic.localeCompare(b.baslangic) || a.id - b.id);
}

/**
 * aktifGunler: kişi kimliği → Günlük'e yazdığı günler; null ise aktiflik
 * okunamadı. programGunleri: Günlük aktifliğinin program takvimi.
 */
export function tumListeModeli(
  girdi: ListeGirdisi,
  aktifGunler: ReadonlyMap<string, readonly Gun[]> | null,
  programGunleri: readonly Gun[],
): TumListeModeli {
  const sprintler = baslamisSprintler(girdi.sprintler ?? [], girdi.bugun);
  const turluVar = girdi.etkinlikler.some((e) => programGunuMu(e) !== null);
  const sayilan = turluVar
    ? girdi.etkinlikler.filter((e) => programGunuMu(e) === true)
    : girdi.etkinlikler;
  const baslangiclar = new Map(
    girdi.katilimcilar.map((k) => [k.id, k.baslangic]),
  );

  const kisiler = katilimciListesi(girdi, []).map((satir) => {
    const baslangic = baslangiclar.get(satir.id)!;
    const kisiSprintleri = sprintler.map((s) => {
      const { oran } = bireyselEtkinlikDevami(satir.id, baslangic, {
        ...girdi,
        etkinlikler: sayilan.filter(
          (e) => s.baslangic <= e.gun && e.gun <= s.bitis,
        ),
      });
      return { ad: s.ad, oran, durum: sprintDurumu(oran) };
    });
    const oranlar = kisiSprintleri.flatMap((s) =>
      s.oran === null ? [] : [s.oran],
    );
    const gunler = programGunleri.filter(
      (g) => g >= baslangic && g <= girdi.bugun,
    );
    const aktif = aktifGunler?.get(satir.id);
    return {
      id: satir.id,
      ad: satir.ad,
      ekip: satir.ekip,
      etkinlikOrani: satir.oran,
      aktiflik:
        aktifGunler === null || gunler.length === 0
          ? null
          : (gunler.filter((g) => aktif?.includes(g)).length / gunler.length) *
            100,
      sprintler: kisiSprintleri,
      katildigiSprint: kisiSprintleri.filter(
        (s) => s.durum === "tam" || s.durum === "kismen",
      ).length,
      ortalamaDevam:
        oranlar.length === 0
          ? null
          : oranlar.reduce((a, b) => a + b, 0) / oranlar.length,
    };
  });

  return {
    sprintAdlari: sprintler.map((s) => s.ad),
    ekipler: [
      ...new Set(kisiler.flatMap((k) => (k.ekip === null ? [] : [k.ekip]))),
    ].sort(new Intl.Collator("tr").compare),
    kisiler,
  };
}
