import { bugunuKapsayanSprint } from "@/lib/aktif-sprint";
import type { Gun } from "@/lib/devam";

// Program, sprint ve hafta seçimi (adresten): başlangıç planı (T-41.2) ve
// kapanmış sprint sonucu (T-45.2) ekranları kullanır. Saf; ekranların
// veri.ts'i okur, burası seçer.

type Parametre = string | string[] | undefined;

export interface Program {
  id: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

export interface Sprint {
  id: number;
  programId: number;
  ad: string;
  baslangic: Gun;
  bitis: Gun;
}

const GUN = /^\d{4}-\d{2}-\d{2}$/;

const tekDeger = (p: Parametre) => (Array.isArray(p) ? p[0] : p);

/**
 * Bugünü kapsayan program; yoksa bugünden önce başlamış en son program.
 * Başlangıç günü aynı olanlarda bitişi daha geç olan, o da aynıysa kimliği
 * büyük olan seçilir; böylece bugünü kapsayan birden çok program varsa (ör.
 * seed ve gerçek takvim) kısa seed programına değil gerçek programa düşülür.
 * Ekip listesinin program seçicisiyle (programSecenekleri) aynı kural.
 */
export function guncelProgram(
  programlar: readonly Program[],
  bugun: Gun,
): Program | null {
  const sirali = [...programlar].sort(
    (a, b) =>
      b.baslangic.localeCompare(a.baslangic) ||
      b.bitis.localeCompare(a.bitis) ||
      b.id - a.id,
  );
  return (
    sirali.find((p) => p.baslangic <= bugun && bugun <= p.bitis) ??
    sirali.find((p) => p.baslangic <= bugun) ??
    null
  );
}

/** Programın sprintleri, başlangıca göre sıralı. */
export function programinSprintleri(
  sprintler: readonly Sprint[],
  programId: number,
): Sprint[] {
  return sprintler
    .filter((s) => s.programId === programId)
    .sort((a, b) => a.baslangic.localeCompare(b.baslangic));
}

/**
 * Seçili sprint: adresteki ?sprint= programın sprintlerinden biriyse o;
 * değilse bugünü kapsayan sprint; o da yoksa null (ekran sprint seçtirir).
 */
export function sprintSec(
  sprintler: readonly Sprint[],
  parametre: Parametre,
  bugun: Gun,
): Sprint | null {
  const id = Number(tekDeger(parametre));
  return (
    sprintler.find((s) => s.id === id) ??
    bugunuKapsayanSprint(sprintler, bugun) ??
    null
  );
}

/** Seçili hafta günü: adresteki ?hafta= geçerli bir günse o, değilse bugün. */
export function haftaGunu(parametre: Parametre, bugun: Gun): Gun {
  const deger = tekDeger(parametre);
  return deger && GUN.test(deger) && !Number.isNaN(Date.parse(deger))
    ? deger
    : bugun;
}

/**
 * Kapanmış sprintler (bitişi bugünden önce) ve seçili olan: adresteki
 * ?sprint= kapanmış bir sprintse o; değilse son kapanan; yoksa null.
 */
export function kapanmisSprintSec(
  sprintler: readonly Sprint[],
  parametre: Parametre,
  bugun: Gun,
): { kapanmislar: Sprint[]; secili: Sprint | null } {
  const kapanmislar = sprintler.filter((s) => s.bitis < bugun);
  const id = Number(tekDeger(parametre));
  return {
    kapanmislar,
    secili:
      kapanmislar.find((s) => s.id === id) ??
      kapanmislar[kapanmislar.length - 1] ??
      null,
  };
}

/** Sprintten sonraki ilk sprint (başlangıca göre); yoksa null. */
export function sonrakiSprint(
  sprintler: readonly Sprint[],
  sprint: Sprint,
): Sprint | null {
  return (
    [...sprintler]
      .filter((s) => s.baslangic > sprint.baslangic)
      .sort((a, b) => a.baslangic.localeCompare(b.baslangic))[0] ?? null
  );
}
