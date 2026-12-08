import type { TarihGirdisi } from "./gecikme";
import { tamamlandiMi } from "./is-sayim";
import { kartEtiketiniAyristir, type Squad } from "./kart-etiketi";
import type { PlanEpigi, SprintBaslangicPlani } from "./sprint-baslangic-plani";
import {
  teslimListesi,
  type EpicGuncelDurumu,
  type TeslimEtiketi,
  type TeslimSatiri,
} from "./teslim-etiketi";

// Planın epic'lere göre gruplanması · T-41.2 · T-42.1
//
// Kayıt (T-41.1), sprint listesindeki üst görevi olmayan bütün kartları
// saklar. PO kararı (Sıla Aktaş, 8 Aralık): planda yalnızca epic'ler. Epic
// bilgisi kart etiketlerinde (T-42.3: <squad>-eN; pi-epic-N geriye dönük).
// Tech Lead kararı (Selçuk, 8 Aralık): kartlar epic etiketine göre gruplu
// listelenir, her grubun başında epic özeti; epic etiketi olmayan kart plana
// girmez. "Kart bazında plan" sorusu PO'da açık; cevap "yalnızca epic
// satırları" olursa ekran yalnızca EpicGrubu başlıklarını gösterir, kural
// burada kalır.
//
// Etiketler bugünkü etiketlerdir (izleme.task_tags), kayıt anındaki değil.

/** Kartın etiketlerinden epic'i; epic yoksa ya da çakışıyorsa null. */
export function kartinEpigi(
  etiketler: readonly string[],
): { squad: Squad; epic: number } | null {
  const sonuc = kartEtiketiniAyristir(etiketler);
  return sonuc.squad !== null && sonuc.epic !== null
    ? { squad: sonuc.squad, epic: sonuc.epic }
    : null;
}

/**
 * Plana girecek kartlar: yalnızca epic etiketi olanlar. Planın hafta / bugüne
 * kadar sayıları (planOzeti) bu süzülmüş kayıtla hesaplanır.
 */
export function planiEpicKartlarinaSuz(
  plan: SprintBaslangicPlani,
  etiketler: ReadonlyMap<string, readonly string[]>,
): SprintBaslangicPlani {
  return {
    ...plan,
    epicler: plan.epicler.filter(
      (kart) => kartinEpigi(etiketler.get(kart.id) ?? []) !== null,
    ),
  };
}

/** Teslim etiketlerinin türe göre sayısı. */
export type TeslimToplami = Record<TeslimEtiketi["tur"], number>;

export interface EpicGrubu {
  /** "pi-e2" gibi; grubun kimliği. */
  anahtar: string;
  squad: Squad;
  epic: number;
  /** Epic'in kartları, teslim etiketleriyle; ilk teslime sonra ada göre. */
  kartlar: TeslimSatiri[];
  kartSayisi: number;
  /** Bugün kapalı (CLOSED) kartlar. */
  kapananSayisi: number;
  /** Kartların ilk teslim tarihlerinin en geçi; hiçbirinde yoksa null. */
  enGecIlkTeslim: string | null;
  teslimToplami: TeslimToplami;
}

const BOS_TOPLAM: TeslimToplami = {
  zamaninda: 0,
  gec: 0,
  bugun: 0,
  gecikmis: 0,
  acik: 0,
  dogrulanamadi: 0,
};

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

/**
 * Planı epic gruplarına ayırır (tek yer). Epic etiketi olmayan kart alınmaz.
 * Gruplar squad'a, sonra epic numarasına göre sıralı.
 */
export function planEpicleri(
  plan: SprintBaslangicPlani,
  etiketler: ReadonlyMap<string, readonly string[]>,
  guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>,
  simdi: TarihGirdisi = new Date(),
): EpicGrubu[] {
  const suzulmus = planiEpicKartlarinaSuz(plan, etiketler);
  const satirlar = new Map(
    teslimListesi({ plan: suzulmus, guncelDurumlar }, simdi).map((s) => [
      s.id,
      s,
    ]),
  );

  const gruplar = new Map<string, EpicGrubu>();
  for (const kart of suzulmus.epicler as readonly PlanEpigi[]) {
    const ait = kartinEpigi(etiketler.get(kart.id) ?? []);
    const satir = satirlar.get(kart.id);
    if (ait === null || satir === undefined) continue;
    const anahtar = `${ait.squad}-e${ait.epic}`;
    const grup = gruplar.get(anahtar) ?? {
      anahtar,
      ...ait,
      kartlar: [],
      kartSayisi: 0,
      kapananSayisi: 0,
      enGecIlkTeslim: null,
      teslimToplami: { ...BOS_TOPLAM },
    };
    grup.kartlar.push(satir);
    grup.kartSayisi++;
    const guncel = guncelDurumlar.get(kart.id);
    if (guncel && tamamlandiMi(guncel.durum)) grup.kapananSayisi++;
    if (
      satir.hedefGun !== null &&
      (grup.enGecIlkTeslim === null || satir.hedefGun > grup.enGecIlkTeslim)
    ) {
      grup.enGecIlkTeslim = satir.hedefGun;
    }
    grup.teslimToplami[satir.etiket.tur]++;
    gruplar.set(anahtar, grup);
  }

  for (const grup of gruplar.values()) {
    grup.kartlar.sort(
      (a, b) =>
        (a.hedefGun ?? "9999").localeCompare(b.hedefGun ?? "9999") ||
        tr(a.ad, b.ad),
    );
  }
  return [...gruplar.values()].sort(
    (a, b) => tr(a.squad, b.squad) || a.epic - b.epic,
  );
}

const TOPLAM_ADLARI: [TeslimEtiketi["tur"], string][] = [
  ["zamaninda", "Zamanında"],
  ["gec", "Geç"],
  ["gecikmis", "Gecikmiş"],
  ["bugun", "Bugün teslim"],
  ["acik", "Açık"],
  ["dogrulanamadi", "Doğrulanamadı"],
];

/** Başlıkta etiket toplamı: "2 Zamanında · 1 Gecikmiş"; sıfırlar yazılmaz. */
export function teslimToplamiMetni(toplam: TeslimToplami): string {
  const parcalar = TOPLAM_ADLARI.filter(([tur]) => toplam[tur] > 0).map(
    ([tur, ad]) => `${toplam[tur]} ${ad}`,
  );
  return parcalar.length > 0 ? parcalar.join(" · ") : "—";
}
