import { bugunuKapsayanSprint } from "@/lib/aktif-sprint";
import type { Gun } from "@/lib/devam";

// Program, sprint ve hafta seçimi (adresten): başlangıç planı (T-41.2) ve
// kapanmış sprint sonucu (T-45.2) ekranları kullanır; programın kapsamını
// (bitişik dönem zinciri) katılım ekranları kullanır (T-1.1). Saf; ekranların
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

/**
 * Programın kapsamı: bugünkü dönem (guncelProgram) ve ona bitişik dönemlerin
 * zinciri. Selçuk, 10 Aralık: katılım ekranlarında dönem programın tamamıdır,
 * tek iterasyon değil (bugün 19 Kasım–18 Aralık).
 *   - Geriye: bitişi, zincirin ilk döneminin başlangıcından bir gün önce olan
 *     dönem eklenir; ileriye: başlangıcı, son dönemin bitişinden bir gün
 *     sonra olan dönem. Boşluk ya da çakışma zinciri keser; bu yüzden seed
 *     dönemleri (gerçek takvime bitişik değil) girmez.
 *   - Aynı yere birden çok aday varsa guncelProgram'ın sırası geçerli
 *     (bitişi geç olan, sonra kimliği büyük olan).
 * Program başlangıcı ilk dönemin, bitişi son dönemin günüdür. Program yoksa
 * null.
 */
export interface ProgramKapsami {
  /** Bugünkü dönem. */
  guncel: Program;
  /** Zincirdeki dönemler, başlangıca göre sıralı. */
  donemler: Program[];
  /** Zincirdeki dönemlerin kimlikleri (ortak.iterations.id). */
  kimlikler: ReadonlySet<number>;
  baslangic: Gun;
  bitis: Gun;
}

/** YYYY-MM-DD gününe gün ekler (UTC üzerinden; saat dilimi etkilemez). */
function gunEkle(gun: Gun, fark: number): Gun {
  const t = new Date(`${gun}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + fark);
  return t.toISOString().slice(0, 10);
}

/** Bugünkü programın kapsamı (yukarıdaki kural); program yoksa null. */
export function programKapsami(
  programlar: readonly Program[],
  bugun: Gun,
): ProgramKapsami | null {
  const guncel = guncelProgram(programlar, bugun);
  if (guncel === null) return null;
  return donemZinciri(programlar, guncel);
}

/**
 * Bir dönemden başlayarak bitişik dönem zinciri (programKapsami'nin kuralı);
 * `guncel` başlangıç dönemidir.
 */
function donemZinciri(
  programlar: readonly Program[],
  guncel: Program,
): ProgramKapsami {
  const sirali = [...programlar].sort(
    (a, b) => b.bitis.localeCompare(a.bitis) || b.id - a.id,
  );
  const donemler = [guncel];
  const kullanilan = new Set([guncel.id]);

  for (;;) {
    const ilk = donemler[0];
    const onceki = sirali.find(
      (p) => !kullanilan.has(p.id) && p.bitis === gunEkle(ilk.baslangic, -1),
    );
    if (!onceki) break;
    donemler.unshift(onceki);
    kullanilan.add(onceki.id);
  }
  for (;;) {
    const son = donemler[donemler.length - 1];
    const sonraki = sirali.find(
      (p) => !kullanilan.has(p.id) && p.baslangic === gunEkle(son.bitis, 1),
    );
    if (!sonraki) break;
    donemler.push(sonraki);
    kullanilan.add(sonraki.id);
  }

  return {
    guncel,
    donemler,
    kimlikler: kullanilan,
    baslangic: donemler[0].baslangic,
    bitis: donemler[donemler.length - 1].bitis,
  };
}

/**
 * Program dönemi: bitişik dönem zinciri (programKapsami'nin kuralı). Anahtarı
 * zincirin ilk döneminin kimliğidir; zincire sonradan eklenen dönem anahtarı
 * değiştirmez. Ürün hedefi (E6-T09) bu anahtarla saklanır.
 */
export interface ProgramDonemi {
  /** Zincirin ilk döneminin kimliği (ortak.iterations.id). */
  anahtar: number;
  /** Zincirdeki dönemler, başlangıca göre sıralı. */
  donemler: Program[];
  baslangic: Gun;
  bitis: Gun;
}

function programDonemi(kapsam: ProgramKapsami): ProgramDonemi {
  return {
    anahtar: kapsam.donemler[0].id,
    donemler: kapsam.donemler,
    baslangic: kapsam.baslangic,
    bitis: kapsam.bitis,
  };
}

/** Bugünkü program dönemi (programKapsami); dönem yoksa null. */
export function guncelProgramDonemi(
  programlar: readonly Program[],
  bugun: Gun,
): ProgramDonemi | null {
  const kapsam = programKapsami(programlar, bugun);
  return kapsam === null ? null : programDonemi(kapsam);
}

/**
 * Bütün program dönemleri, yeniden eskiye (başlangıç, eşitse bitişi geç olan
 * önce). Her dönemden zincir kurulur ve aynı anahtarlı zincirler bir kez
 * alınır; seed dönemleri gerçek takvime bitişik olmadığı için ayrı program
 * dönemi olarak görünür. Bir dönemin zinciri bugünkü programdan farklı
 * kurulsa da bugünkü program dönemi (guncelProgramDonemi) listede yer alır.
 */
export function programDonemleri(
  programlar: readonly Program[],
  bugun: Gun,
): ProgramDonemi[] {
  const bulunan = new Map<number, ProgramDonemi>();
  const guncel = guncelProgramDonemi(programlar, bugun);
  if (guncel !== null) bulunan.set(guncel.anahtar, guncel);
  // guncelProgram'ın sırası: aynı anahtara iki zincir düşerse bitişi geç
  // (gerçek) dönemden kurulan alınır, seed'den kurulan değil.
  const sirali = [...programlar].sort(
    (a, b) =>
      b.baslangic.localeCompare(a.baslangic) ||
      b.bitis.localeCompare(a.bitis) ||
      b.id - a.id,
  );
  for (const p of sirali) {
    const pd = programDonemi(donemZinciri(programlar, p));
    if (!bulunan.has(pd.anahtar)) bulunan.set(pd.anahtar, pd);
  }
  return [...bulunan.values()].sort(
    (a, b) =>
      b.baslangic.localeCompare(a.baslangic) ||
      b.bitis.localeCompare(a.bitis) ||
      b.anahtar - a.anahtar,
  );
}

/** ortak.iterations satırını Program'a çevirir. */
export function iterasyondanProgram(satir: {
  id: number;
  name?: string | null;
  starts_on: string;
  ends_on: string;
}): Program {
  return {
    id: satir.id,
    ad: satir.name ?? "",
    baslangic: satir.starts_on,
    bitis: satir.ends_on,
  };
}

/**
 * Programa ait etkinliklerin kimlikleri (ortak.events.id, metin olarak):
 * iterasyonu zincirde olanlar. Program yoksa boş; iterasyonsuz etkinlik
 * (ör. showcase) sayılmaz.
 */
export function programEtkinlikleri(
  kapsam: ProgramKapsami | null,
  olaylar: readonly { id: number | string; iteration_id: number | null }[],
): Set<string> {
  if (kapsam === null) return new Set();
  return new Set(
    olaylar
      .filter(
        (o) => o.iteration_id !== null && kapsam.kimlikler.has(o.iteration_id),
      )
      .map((o) => String(o.id)),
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
