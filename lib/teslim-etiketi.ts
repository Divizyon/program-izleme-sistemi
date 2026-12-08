// Teslim etiketleri · T-42.1
//
// US-42: Direktör, seçtiği tarihe kadar teslim edilmesi gereken epic'lerden
// hangilerinin zamanında teslim edildiğini, hangilerinin geciktiğini ve
// hangilerinin hâlâ açık olduğunu görmek ister (AC-42.1, AC-42.2).
// Kuralın yazılı hali docs/kurallar/teslim-etiketi.md'de.
//
// Özet:
//   Epic listesi sprint başlangıç planından gelir (T-41.1); her epic'in ilk
//   teslim tarihi hedef gündür. Her epic için hedef gün, o gündeki statü ve
//   kapanış tarihi gösterilir.
//   Şu an açık epic (yeniden açılan da):
//     hedef bugün → "Bugün teslim edilecek"
//     hedef geçmiş → "Gecikmiş (N gün)"  (gecikme kuralı, T-47.0)
//     hedef ileride → "Açık"
//   Şu an kapalı epic:
//     hedef bugün ya da ileride → "Zamanında" (hedeften önce kapanmış)
//     hedef geçmiş → hedef gündeki statüye bakılır: kapalıysa "Zamanında",
//     açıksa "Geç". O günün statüsü bulunamazsa "Doğrulanamadı".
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
  /** Kapanış anı (clickup_closed_at); kapanmamışsa null. */
  kapanisZamani: string | null;
}

/** Bir senkron çalışmasındaki statü (izleme.task_snapshots satırı). */
export interface StatuKaydi {
  /** snapshot_at */
  zaman: TarihGirdisi;
  /** status_name */
  durum: string | null;
}

/**
 * Hedef gündeki statü: o günün (Türkiye saati) son senkron kaydındaki durum.
 * O gün kayıt yoksa ya da durum boşsa null; bu durumda etiket "Doğrulanamadı".
 */
export function hedefGunuStatusu(
  kayitlar: readonly StatuKaydi[],
  hedefGun: string,
): string | null {
  let sonZaman = -Infinity;
  let sonDurum: string | null = null;
  for (const kayit of kayitlar) {
    if (yerelGun(kayit.zaman) !== hedefGun) continue;
    const zaman = new Date(kayit.zaman).getTime();
    if (zaman >= sonZaman) {
      sonZaman = zaman;
      sonDurum = kayit.durum;
    }
  }
  return sonDurum;
}

export interface TeslimEtiketiGirdisi {
  /** Plandaki ilk teslim tarihi; yoksa null. */
  hedefGun: string | null;
  /** Epic'in bugünkü hali; epic artık bulunamıyorsa null. */
  guncel: EpicGuncelDurumu | null;
  /** Hedef gündeki statü (hedefGunuStatusu); bulunamadıysa null. */
  hedefGunuDurumu: string | null;
}

/** Epic'in teslim etiketi. `simdi` testlerde sabit bir an vermek içindir. */
export function teslimEtiketi(
  girdi: TeslimEtiketiGirdisi,
  simdi: TarihGirdisi = new Date(),
): TeslimEtiketi {
  const { hedefGun, guncel } = girdi;
  // Hedef ya da bugünkü durum yoksa karşılaştırma yapılamaz.
  if (hedefGun === null || guncel === null) return { tur: "dogrulanamadi" };

  const bugun = yerelGun(simdi);

  if (!tamamlandiMi(guncel.durum)) {
    // Açık (yeniden açılan epic de açıktır).
    if (hedefGun === bugun) return { tur: "bugun" };
    const sonuc = gecikme({ durum: guncel.durum, hedefTarih: hedefGun }, simdi);
    return sonuc.durum === "gecikmis"
      ? { tur: "gecikmis", gun: sonuc.gun }
      : { tur: "acik" };
  }

  // Kapalı ve hedef henüz geçmemiş: hedeften önce kapanmış.
  if (hedefGun >= bugun) return { tur: "zamaninda" };

  // Kapalı ve hedef geçmiş: hedef gündeki statüye bakılır.
  if (girdi.hedefGunuDurumu === null) return { tur: "dogrulanamadi" };
  return tamamlandiMi(girdi.hedefGunuDurumu)
    ? { tur: "zamaninda" }
    : { tur: "gec" };
}

export interface TeslimSatiri {
  id: string;
  ad: string;
  ekip: string | null;
  /** İlk hedef tarih ("YYYY-AA-GG"); yoksa null. */
  hedefGun: string | null;
  /** Hedef gündeki statü; hedef gelmediyse ya da bulunamadıysa null. */
  hedefGunuDurumu: string | null;
  /** Kapanış anı; epic açıksa null. */
  kapanisZamani: string | null;
  etiket: TeslimEtiketi;
  metin: string;
}

export interface TeslimListesiGirdisi {
  plan: SprintBaslangicPlani;
  /** Epic kimliğine göre bugünkü hal. */
  guncelDurumlar: ReadonlyMap<string, EpicGuncelDurumu>;
  /** Epic kimliğine göre senkron kayıtları. */
  statuKayitlari: ReadonlyMap<string, readonly StatuKaydi[]>;
}

/**
 * Plandaki epic'leri teslim etiketleriyle listeler (plandaki sırayla).
 * Yeniden açılan epic'in kapanış zamanı gösterilmez: açık görünür.
 */
export function teslimListesi(
  girdi: TeslimListesiGirdisi,
  simdi: TarihGirdisi = new Date(),
): TeslimSatiri[] {
  const bugun = yerelGun(simdi);
  return girdi.plan.epicler.map((epic: PlanEpigi): TeslimSatiri => {
    const guncel = girdi.guncelDurumlar.get(epic.id) ?? null;
    const hedefGun = epic.ilkTeslimTarihi;
    const hedefGunuDurumu =
      hedefGun !== null && hedefGun < bugun
        ? hedefGunuStatusu(girdi.statuKayitlari.get(epic.id) ?? [], hedefGun)
        : null;
    const etiket = teslimEtiketi({ hedefGun, guncel, hedefGunuDurumu }, simdi);
    const kapali = guncel !== null && tamamlandiMi(guncel.durum);
    return {
      id: epic.id,
      ad: epic.ad,
      ekip: epic.ekip,
      hedefGun,
      hedefGunuDurumu,
      kapanisZamani: kapali ? guncel.kapanisZamani : null,
      etiket,
      metin: teslimEtiketiMetni(etiket),
    };
  });
}
