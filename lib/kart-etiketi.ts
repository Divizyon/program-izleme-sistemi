// Kart etiketi ayrıştırma · T-42.3
//
// Bir ClickUp kartının etiketlerinden hangi squad'a, hangi epic'e ve hangi
// US'ye ait olduğunu çıkarır. Kuralın yazılı hali
// docs/kurallar/kart-etiketi.md'de.
//
// Etiket standardı (8 Aralık 2026):
//   <squad>-e<N>       epic         ör. pi-e2, gnl-e1, mkt-e3, d360-e3
//   <squad>-us-<kod>   US           ör. pi-us-31, gnl-us-2-1, d360-us-3-4-6
//   altyapi            US'si olmayan kart (kurulum, ortam, belge, DevOps)
//   Squad kısaltmaları: pi, gnl, mkt, d360. Feature seviyesi yok.
//   Alt görevler etiketlenmez; bağlı oldukları kartın etiketini kullanır.
//
// Program İzleme 8 Aralık 2026'da `pi-epic-N`'den `pi-eN`'e geçti (ClickUp'ta
// `pi-epic-*` kalmadı). `pi-epic-N` geriye dönük uyum için hâlâ epic olarak
// tanınır: izleme.task_tags'te eski satırlar kalmış olabilir.
//
// Bu dosya yalnızca ayrıştırır; ekranlara bağlanmaz. Sprint başlangıç
// planındaki `epicMi()` (lib/sprint-baslangic-plani.ts) bu fonksiyonu
// kullanmıyor: epic tanımı PO'da açık soru.

import type { Database } from "./database.types";

export const SQUADLAR = ["pi", "gnl", "mkt", "d360"] as const;
export type Squad = (typeof SQUADLAR)[number];

/** Etiketlerde bulunan tutarsızlık ya da eksik. */
export type KartEtiketiSorunu =
  /** Kartta epic etiketi yok (yalnızca `altyapi` olan kart için aranmaz). */
  | "epic-yok"
  /** Kartta ne US etiketi ne `altyapi` var. */
  | "us-yok"
  /** Birden çok farklı epic etiketi var; epic boş bırakılır. */
  | "birden-cok-epic"
  /** Birden çok farklı US etiketi var; US boş bırakılır. */
  | "birden-cok-us"
  /** Etiketler birden çok squad'ı gösteriyor; squad boş bırakılır. */
  | "birden-cok-squad"
  /** `altyapi` ile bir US etiketi birlikte. */
  | "altyapi-ve-us";

export interface KartEtiketi {
  /** Epic ya da US etiketinden okunan squad; bulunamazsa ya da çakışırsa null. */
  squad: Squad | null;
  /** Epic numarası (`pi-e2` → 2); yoksa ya da çakışırsa null. */
  epic: number | null;
  /** US kodu, `-` ile (`gnl-us-2-1` → "2-1"); yoksa ya da çakışırsa null. */
  us: string | null;
  /** Kartta `altyapi` etiketi var mı. */
  altyapi: boolean;
  /**
   * Standarda girmeyen etiketler (ör. `mobil`, `adim-2a`), kartta yazıldığı
   * gibi. Sonucu etkilemez; yalnızca bilgi içindir.
   */
  bilinmeyen: string[];
  /** Bulunan sorunlar; sırası sabittir (KartEtiketiSorunu tanımındaki sıra). */
  sorunlar: KartEtiketiSorunu[];
}

const SQUAD_DESENI = SQUADLAR.join("|");
const EPIC = new RegExp(`^(${SQUAD_DESENI})-e(\\d+)$`);
/** Program İzleme'nin bugünkü biçimi; `pi-eN` ile aynı anlamda. */
const PI_EPIC_ESKI = /^(pi)-epic-(\d+)$/;
const US = new RegExp(`^(${SQUAD_DESENI})-us-(\\d+(?:-\\d+)*)$`);
const ALTYAPI = "altyapi";

const SORUN_SIRASI: readonly KartEtiketiSorunu[] = [
  "epic-yok",
  "us-yok",
  "birden-cok-epic",
  "birden-cok-us",
  "birden-cok-squad",
  "altyapi-ve-us",
];

/** Etiketi karşılaştırma için hazırlar: baş/son boşluk ve büyük harf etkisiz. */
function normallestir(etiket: string): string {
  return etiket.trim().toLowerCase();
}

/**
 * Bir kartın etiketlerini ayrıştırır. Saf fonksiyondur: aynı girdiye aynı
 * sonucu verir, girdiyi değiştirmez. Etiketlerin sırası sonucu etkilemez.
 *
 * Alt görevler için çağrılmamalıdır; bunun için `kartEtiketiniOku`'yu kullanın.
 */
export function kartEtiketiniAyristir(
  etiketler: readonly string[],
): KartEtiketi {
  const squadlar = new Set<Squad>();
  const epicler = new Set<number>();
  const usler = new Set<string>();
  const bilinmeyen: string[] = [];
  let altyapi = false;

  for (const ham of etiketler) {
    const etiket = normallestir(ham);
    if (etiket === "") continue;

    if (etiket === ALTYAPI) {
      altyapi = true;
      continue;
    }

    const epicEslesme = EPIC.exec(etiket) ?? PI_EPIC_ESKI.exec(etiket);
    if (epicEslesme) {
      squadlar.add(epicEslesme[1] as Squad);
      epicler.add(Number(epicEslesme[2]));
      continue;
    }

    const usEslesme = US.exec(etiket);
    if (usEslesme) {
      squadlar.add(usEslesme[1] as Squad);
      usler.add(usEslesme[2]);
      continue;
    }

    bilinmeyen.push(ham);
  }

  const sorunlar = new Set<KartEtiketiSorunu>();
  if (epicler.size === 0 && !(altyapi && usler.size === 0)) {
    sorunlar.add("epic-yok");
  }
  if (usler.size === 0 && !altyapi) sorunlar.add("us-yok");
  if (epicler.size > 1) sorunlar.add("birden-cok-epic");
  if (usler.size > 1) sorunlar.add("birden-cok-us");
  if (squadlar.size > 1) sorunlar.add("birden-cok-squad");
  if (altyapi && usler.size > 0) sorunlar.add("altyapi-ve-us");

  return {
    squad: squadlar.size === 1 ? [...squadlar][0] : null,
    epic: epicler.size === 1 ? [...epicler][0] : null,
    us: usler.size === 1 ? [...usler][0] : null,
    altyapi,
    bilinmeyen,
    sorunlar: SORUN_SIRASI.filter((s) => sorunlar.has(s)),
  };
}

/** Etiketi okunacak kart (izleme.tasks satırının gereken kısmı). */
export interface EtiketliKart {
  /** Üst görev (parent_task_id); üst görevi yoksa null. */
  ustGorevId: string | null;
  etiketler: readonly string[];
}

/**
 * Kartın etiketini okur. Alt görevler etiketlenmez ve değerlendirilmez:
 * alt görev için null döner; alt görev bağlı olduğu kartın etiketini kullanır.
 */
export function kartEtiketiniOku(kart: EtiketliKart): KartEtiketi | null {
  if (kart.ustGorevId !== null) return null;
  return kartEtiketiniAyristir(kart.etiketler);
}

/** izleme.task_tags satırı (görev başına birden çok satır). */
export type GorevEtiketiSatiri =
  Database["izleme"]["Tables"]["task_tags"]["Row"];

/**
 * izleme.task_tags'ten görevlerin etiketlerini okuyan yardımcının arayüzü.
 * Uygulaması ekrana bağlanırken (T-41.x, T-42.2, T-45.x, T-48.1) yazılır;
 * oturumla okunur, yalnızca aktif görevler (`tasks.is_active`) verilir.
 * Etiketi olmayan görev sonuçta boş dizi olarak yer alır.
 */
export type GorevEtiketleriniOku = (
  gorevIdleri: readonly string[],
) => Promise<ReadonlyMap<string, readonly string[]>>;

/** task_tags satırlarını görev kimliğine göre toplar. */
export function etiketleriGorevlereGoreTopla(
  satirlar: readonly GorevEtiketiSatiri[],
): Map<string, string[]> {
  const sonuc = new Map<string, string[]>();
  for (const { clickup_task_id, tag } of satirlar) {
    const liste = sonuc.get(clickup_task_id);
    if (liste) liste.push(tag);
    else sonuc.set(clickup_task_id, [tag]);
  }
  return sonuc;
}
