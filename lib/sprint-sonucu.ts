import { kartinEpigi } from "./plan-epicleri";
import type { Squad } from "./kart-etiketi";
import type { SprintBaslangicPlani } from "./sprint-baslangic-plani";
import type { SprintKapanisKaydi } from "./sprint-kapanis";

// Kapanmış sprintin sonucu · T-45.2 (US-45, AC-45.2, AC-45.3)
//
// Sprint başlangıç planı (T-41.1) ile kapanış kaydı (T-45.1) karşılaştırılır;
// ikisi de değişmez kayıtlardır:
//   Plandan teslim edilen      : planda var, kapanışta Tamamlanan.
//   Plandan teslim edilmeyen   : planda var, kapanışta Bekleyen ya da
//                                kapanışta sprintte yok.
//   Sonradan eklenip teslim    : planda yok, kapanışta Tamamlanan.
//   Sonradan eklenip açık kalan: planda yok, kapanışta Bekleyen (PO, Sıla
//                                Aktaş, 10 Aralık 02:24).
// Yalnızca epic etiketli kartlar (PO, 8 Aralık; lib/plan-epicleri.ts) ve
// epic'e göre gruplu.
//
// Devredilen: teslim edilmeyen kart, bir sonraki sprintin başlangıç planında
// ya da kapanış kaydında varsa o sprinte devredilmiş sayılır.
// Sonradan kapanan kart kapandığı sprintte teslim sayılır; eski sprintin
// kaydı değişmediği için orada açık kalır (kayıtlar yalnızca eklenir).

export type SonucGrubu =
  | "plandan_teslim"
  | "plandan_teslim_edilmeyen"
  | "sonradan_teslim"
  | "sonradan_acik";

export const SONUC_GRUBU_ADLARI: Record<SonucGrubu, string> = {
  plandan_teslim: "Plandan teslim edilen",
  plandan_teslim_edilmeyen: "Plandan teslim edilmeyen",
  sonradan_teslim: "Sonradan eklenip teslim edilen",
  sonradan_acik: "Sonradan eklenip açık kalan",
};

export const SONUC_GRUPLARI: readonly SonucGrubu[] = [
  "plandan_teslim",
  "plandan_teslim_edilmeyen",
  "sonradan_teslim",
  "sonradan_acik",
];

export interface SonucKarti {
  id: string;
  ad: string;
  ekip: string | null;
  /** Kapanıştaki durum metni: "Tamamlanan", "Bekleyen" ya da "Kapanışta sprintte yok". */
  kapanisDurumu: string;
  /**
   * Kapanışta açık kalan kartlarda (plandan teslim edilmeyen, sonradan eklenip
   * açık kalan) devir bilgisi; teslim edilenlerde null.
   */
  devir: Devir | null;
}

export interface SonucEpigi {
  anahtar: string;
  squad: Squad;
  epic: number;
  kartlar: SonucKarti[];
}

export interface SonucBolumu {
  grup: SonucGrubu;
  ad: string;
  sayi: number;
  epicler: SonucEpigi[];
}

/** Sonraki sprintin kayıtları (devir için); yoksa boş. */
export interface SonrakiSprint {
  ad: string;
  plan: SprintBaslangicPlani | null;
  kapanis: SprintKapanisKaydi | null;
}

/**
 * Devir: sonraki sprintin plan ya da kapanış kaydında varsa devredildi.
 * Sonraki sprintin hiç kaydı yoksa (sprint yok ya da henüz başlamadı)
 * bilinmiyor.
 */
export type Devir =
  | { tur: "devredildi"; sprint: string }
  | { tur: "devredilmedi" }
  | { tur: "bilinmiyor" };

export const KAPANISTA_YOK_METNI = "Kapanışta sprintte yok";

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

/**
 * Kapanmış sprintin dört grubu. Plan kaydı yoksa (null) her kapanan kart
 * "sonradan eklenip teslim" sayılmaz; plan olmadan karşılaştırma yapılamaz,
 * çağıran ekran bunu ayrıca söyler.
 */
export function sprintSonucu(girdi: {
  plan: SprintBaslangicPlani;
  kapanis: SprintKapanisKaydi;
  etiketler: ReadonlyMap<string, readonly string[]>;
  sonraki: SonrakiSprint | null;
}): SonucBolumu[] {
  const { plan, kapanis, etiketler, sonraki } = girdi;
  const kapanistaki = new Map(kapanis.gorevler.map((g) => [g.id, g]));
  const plandaki = new Map(plan.epicler.map((k) => [k.id, k]));
  const sonrakiKartlar = new Set([
    ...(sonraki?.plan?.epicler.map((k) => k.id) ?? []),
    ...(sonraki?.kapanis?.gorevler.map((g) => g.id) ?? []),
  ]);

  const sonrakiKayitVar = Boolean(sonraki?.plan || sonraki?.kapanis);
  const devirBul = (id: string): Devir =>
    !sonraki || !sonrakiKayitVar
      ? { tur: "bilinmiyor" }
      : sonrakiKartlar.has(id)
        ? { tur: "devredildi", sprint: sonraki.ad }
        : { tur: "devredilmedi" };

  const gruplar = new Map<SonucGrubu, Map<string, SonucEpigi>>(
    SONUC_GRUPLARI.map((g) => [g, new Map()]),
  );
  const ekle = (grup: SonucGrubu, kart: SonucKarti) => {
    const ait = kartinEpigi(etiketler.get(kart.id) ?? []);
    if (ait === null) return; // yalnızca epic etiketli kartlar
    const anahtar = `${ait.squad}-e${ait.epic}`;
    const epicler = gruplar.get(grup)!;
    const epic = epicler.get(anahtar) ?? { anahtar, ...ait, kartlar: [] };
    epic.kartlar.push(kart);
    epicler.set(anahtar, epic);
  };

  for (const kart of plan.epicler) {
    const sonda = kapanistaki.get(kart.id);
    if (sonda?.durum === "tamamlanan") {
      ekle("plandan_teslim", {
        id: kart.id,
        ad: sonda.ad,
        ekip: sonda.ekip,
        kapanisDurumu: "Tamamlanan",
        devir: null,
      });
    } else {
      ekle("plandan_teslim_edilmeyen", {
        id: kart.id,
        ad: sonda?.ad ?? kart.ad,
        ekip: sonda?.ekip ?? kart.ekip,
        kapanisDurumu: sonda ? "Bekleyen" : KAPANISTA_YOK_METNI,
        devir: devirBul(kart.id),
      });
    }
  }
  for (const gorev of kapanis.gorevler) {
    if (plandaki.has(gorev.id)) continue;
    if (gorev.durum === "tamamlanan") {
      ekle("sonradan_teslim", {
        id: gorev.id,
        ad: gorev.ad,
        ekip: gorev.ekip,
        kapanisDurumu: "Tamamlanan",
        devir: null,
      });
    } else {
      ekle("sonradan_acik", {
        id: gorev.id,
        ad: gorev.ad,
        ekip: gorev.ekip,
        kapanisDurumu: "Bekleyen",
        devir: devirBul(gorev.id),
      });
    }
  }

  return SONUC_GRUPLARI.map((grup) => {
    const epicler = [...gruplar.get(grup)!.values()]
      .map((e) => ({ ...e, kartlar: e.kartlar.sort((a, b) => tr(a.ad, b.ad)) }))
      .sort((a, b) => tr(a.squad, b.squad) || a.epic - b.epic);
    return {
      grup,
      ad: SONUC_GRUBU_ADLARI[grup],
      sayi: epicler.reduce((t, e) => t + e.kartlar.length, 0),
      epicler,
    };
  });
}

/** Ekrandaki devir metni. */
export function devirMetni(devir: Devir): string {
  switch (devir.tur) {
    case "devredildi":
      return `Devredildi: ${devir.sprint}`;
    case "devredilmedi":
      return "Devredilmedi";
    case "bilinmiyor":
      return "Devir bilinmiyor (sonraki sprintin kaydı yok)";
  }
}
