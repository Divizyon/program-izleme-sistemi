// Teslim etiketleri · T-42.1
//
// US-42: Direktör, seçtiği tarihe kadar teslim edilmesi gereken epic'lerden
// hangilerinin zamanında teslim edildiğini, hangilerinin geciktiğini ve
// hangilerinin hâlâ açık olduğunu görmek ister (AC-42.1, AC-42.2).
// Kuralın yazılı hali docs/kurallar/teslim-etiketi.md'de.
//
// Özet:
//   Epic listesi sprint başlangıç planından gelir (T-41.1); her epic'in ilk
//   teslim tarihi hedef gündür. Her epic için hedef gün ve kapanış tarihi
//   gösterilir. Veri izleme.tasks'tan okunur; görev geçmişi okunmaz.
//   Şu an açık epic (yeniden açılan da):
//     hedef bugün → "Bugün teslim edilecek"
//     hedef geçmiş → "Gecikmiş (N gün)"  (gecikme kuralı, T-47.0)
//     hedef ileride → "Açık"
//   Şu an kapalı epic (kapanış günü = clickup_closed_at'in Türkiye günü):
//     kapanış günü ≤ hedef gün → "Zamanında"
//     kapanış günü > hedef gün → "Geç"
//     kapanış tarihi boş → "Doğrulanamadı"
//   Günler Türkiye saatine (Europe/Istanbul) göre.

import { gecikme, type TarihGirdisi } from "./gecikme";
import { tamamlandiMi } from "./is-sayim";
import type { PlanEpigi, SprintBaslangicPlani } from "./sprint-baslangic-plani";

const SAAT_DILIMI = "Europe/Istanbul";
const GUN = /^\d{4}-\d{2}-\d{2}$/;

const gunBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: SAAT_DILIMI,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Anın Türkiye saatine göre günü ("YYYY-AA-GG"). Gün metni olduğu gibi döner. */
function yerelGun(tarih: TarihGirdisi): string {
  if (typeof tarih === "string" && GUN.test(tarih)) return tarih;
  const d = tarih instanceof Date ? tarih : new Date(tarih);
  if (Number.isNaN(d.getTime())) {
    throw new RangeError(`Geçersiz tarih: ${String(tarih)}`);
  }
  return gunBicimi.format(d);
}

export type TeslimEtiketi =
  | { tur: "zamaninda" }
  | { tur: "gec" }
  | { tur: "bugun" }
  | { tur: "gecikmis"; gun: number }
  | { tur: "acik" }
  | { tur: "dogrulanamadi" };

export const DOGRULANAMADI_METNI = "Doğrulanamadı";

/** Ekrandaki metin. */
export function teslimEtiketiMetni(etiket: TeslimEtiketi): string {
  switch (etiket.tur) {
    case "zamaninda":
      return "Zamanında";
    case "gec":
      return "Geç";
    case "bugun":
      return "Bugün teslim edilecek";
    case "gecikmis":
      return `Gecikmiş (${etiket.gun} gün)`;
    case "acik":
      return "Açık";
    case "dogrulanamadi":
      return DOGRULANAMADI_METNI;
  }
}

/** Epic'in bugünkü hali (izleme.tasks). */
export interface EpicGuncelDurumu {
  /** ClickUp durumu (status_name); büyük/küçük harf fark etmez. */
  durum: string;
  /** Kapanış anı (clickup_closed_at); yoksa null. */
  kapanisZamani: string | null;
}

export interface TeslimEtiketiGirdisi {
  /** Plandaki ilk teslim tarihi; yoksa null. */
  hedefGun: string | null;
  /** Epic'in bugünkü hali; epic artık bulunamıyorsa null. */
  guncel: EpicGuncelDurumu | null;
}

/** Epic'in teslim etiketi. `simdi` testlerde sabit bir an vermek içindir. */
export function teslimEtiketi(
  girdi: TeslimEtiketiGirdisi,
  simdi: TarihGirdisi = new Date(),
): TeslimEtiketi {
  const { hedefGun, guncel } = girdi;
  // Hedef ya da bugünkü durum yoksa karşılaştırma yapılamaz.
  if (hedefGun === null || guncel === null) return { tur: "dogrulanamadi" };

  if (!tamamlandiMi(guncel.durum)) {
    // Açık (yeniden açılan epic de açıktır).
    if (hedefGun === yerelGun(simdi)) return { tur: "bugun" };
    const sonuc = gecikme({ durum: guncel.durum, hedefTarih: hedefGun }, simdi);
    return sonuc.durum === "gecikmis"
      ? { tur: "gecikmis", gun: sonuc.gun }
      : { tur: "acik" };
  }

  // Kapalı: kapanış günü hedef günle karşılaştırılır.
  if (guncel.kapanisZamani === null) return { tur: "dogrulanamadi" };
  return yerelGun(guncel.kapanisZamani) <= hedefGun
    ? { tur: "zamaninda" }
    : { tur: "gec" };
}

export interface TeslimSatiri {
  id: string;
  ad: string;
  ekip: string | null;
  /** İlk hedef tarih ("YYYY-AA-GG"); yoksa null. */
  hedefGun: string | null;
  /** Kapanış anı; epic açıksa null. */
  kapanisZamani: string | null;
  etiket: TeslimEtiketi;
  metin: string;
}

export interface TeslimListesiGirdisi {
  plan: SprintBaslangicPlani;
  /** Epic kimliğine göre bugünkü hal. */
  guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>;
}

/**
 * Plandaki epic'leri teslim etiketleriyle listeler (plandaki sırayla).
 * Yeniden açılan epic'in kapanış zamanı gösterilmez: açık görünür.
 */
export function teslimListesi(
  girdi: TeslimListesiGirdisi,
  simdi: TarihGirdisi = new Date(),
): TeslimSatiri[] {
  return girdi.plan.epicler.map((epic: PlanEpigi): TeslimSatiri => {
    const guncel = girdi.guncelDurumlar.get(epic.id) ?? null;
    const hedefGun = epic.ilkTeslimTarihi;
    const etiket = teslimEtiketi({ hedefGun, guncel }, simdi);
    const kapali = guncel !== null && tamamlandiMi(guncel.durum);
    return {
      id: epic.id,
      ad: epic.ad,
      ekip: epic.ekip,
      hedefGun,
      kapanisZamani: kapali ? guncel.kapanisZamani : null,
      etiket,
      metin: teslimEtiketiMetni(etiket),
    };
  });
}
