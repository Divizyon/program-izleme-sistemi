import { haftalikDegisim, type DegisimSonucu } from "./degisim";
import { ekipEtkinlikDevami, type Gun } from "./devam";
import type { HaftalikDevamGirdisi } from "./haftalik-devam";

// Sprint bazlı ortalama devam · T-34.1 (US-34; AC-34.1–34.5)
//
// Haftalık grafiğin (T-30.1) sprint karşılığı: programın her sprinti için
// ortalama devam ve bir önceki sprinte göre değişim. Kural belgesi:
// docs/kurallar/sprint-bazli-devam.md.
//
//   - Sprintler ve tarihleri Ortak Veri'den (ortak.sprints) olduğu gibi gelir;
//     programın sprintleri, program kapsamındaki iterasyonlara bağlı olanlardır
//     (programKapsami, T-1.1). Henüz başlamamış sprint listelenmez.
//   - Sprintin oranı haftalık grafikle aynı hesaptır: o sprintin
//     gerçekleşmiş etkinlikleriyle ortak devam kuralı (lib/devam.ts ·
//     ekipEtkinlikDevami), bütün katılımcılar tek grup.
//   - Değişim T-31.0'a göre (lib/degisim.ts): sprint oranı − önceki sprint
//     oranı, puan. İlk sprintte ya da oranlardan biri yoksa değişim yok ("—").
//   - Verisiz sprint %0 değil, oran yok (null).

/** Ortak Veri'deki sprint (ortak.sprints). */
export interface OrtakSprint {
  id: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

export interface SprintNoktasi {
  /** Programın kaçıncı sprinti (1'den başlar). */
  no: number;
  id: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
  /** 0–100; sprintte sayılan etkinlik yoksa null. */
  oran: number | null;
  payda: number;
  /** Bugün bu sprintin içinde: oran o ana kadarki etkinliklerle. */
  devamEdiyor: boolean;
  /** Önceki sprinte göre değişim; ilk sprintte ya da oran yoksa null. */
  degisim: DegisimSonucu | null;
}

export interface SprintDevamGirdisi extends HaftalikDevamGirdisi {
  sprintler: readonly OrtakSprint[];
}

/** Programın başlamış sprintleri için birer nokta, başlangıç tarihine göre. */
export function sprintBazliDevam(girdi: SprintDevamGirdisi): SprintNoktasi[] {
  const sprintler = girdi.sprintler
    .filter((s) => s.baslangic <= girdi.bugun)
    .toSorted((a, b) =>
      a.baslangic !== b.baslangic
        ? a.baslangic.localeCompare(b.baslangic)
        : a.id - b.id,
    );

  const noktalar: SprintNoktasi[] = [];
  for (const [i, s] of sprintler.entries()) {
    const sonuc = ekipEtkinlikDevami(girdi.katilimcilar, {
      etkinlikler: girdi.etkinlikler.filter(
        (e) => s.baslangic <= e.gun && e.gun <= s.bitis,
      ),
      kayitlar: girdi.kayitlar,
      sayilar: girdi.sayilar,
      bugun: girdi.bugun,
    });
    const onceki = noktalar.at(-1);
    noktalar.push({
      no: i + 1,
      id: s.id,
      ad: s.ad,
      baslangic: s.baslangic,
      bitis: s.bitis,
      oran: sonuc.oran,
      payda: sonuc.payda,
      devamEdiyor: s.bitis >= girdi.bugun,
      degisim: onceki ? haftalikDegisim(sonuc.oran, onceki.oran) : null,
    });
  }
  return noktalar;
}
