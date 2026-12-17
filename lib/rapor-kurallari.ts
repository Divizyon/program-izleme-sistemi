// Raporlar · ay seçici ve ortak rapor kuralları · E9-T01
// (US-9.1.1, US-9.1.4; ortak kurallar US-9.2.1, US-9.1.3, US-9.2.2)
//
// Saf kurallar. E9'un diğer işleri (E9-T02…T07) göstergeleri, sprint özetini
// ve dosyaları üretirken bu kuralları buradan çağırır; kendi içinde yeniden
// yazmaz. Kuralın yazılı hali docs/kurallar/rapor-kurallari.md'de.
//
//   - Ay: takvim ayı, Europe/Istanbul ("YYYY-AA"). Ayın 1'i 00:00'dan son
//     günü 23:59:59.999'a kadar.
//   - Ay seçici verinin toplanmaya başladığı aydan içinde bulunulan aya kadar
//     bütün ayları listeler; verisi olmayan ay seçilemez ("Bu ay için veri
//     yok").
//   - Veri gelmeyen göstergenin değeri "Veri yok"; boş bırakılmaz, 0 yazılmaz.
//   - Bitmemiş ay "Ay tamamlanmadı", süren sprint "Sprint devam ediyor"; ikisi
//     de verinin tarihiyle.
//   - Verinin ay ortasında başladığı ilk ay "Veri 2 Aralık'tan itibaren" notu
//     ve kapsanan tarih aralığıyla.
//   - Raporda kişi adı yok: buradaki hiçbir metin kişi verisi taşımaz.

import { type Ay, AY_ADLARI, istanbulAyi } from "@/lib/aylik-degisim";
import { type Gun, istanbulGunu } from "@/lib/devam";
import { formatTarihSaat } from "@/lib/tarih";

export const BU_AY_ICIN_VERI_YOK = "Bu ay için veri yok";
export const VERI_YOK = "Veri yok";
export const AY_TAMAMLANMADI = "Ay tamamlanmadı";
export const SPRINT_DEVAM_EDIYOR = "Sprint devam ediyor";
export const AY_SECIN =
  "Gösterge listesini görmek ve rapor almak için ay seçin.";

const AY = /^(\d{4})-(0[1-9]|1[0-2])$/;
const GUN = /^(\d{4})-(0[1-9]|1[0-2])-(\d{2})$/;

function ayParcalari(ay: Ay): [number, number] {
  const m = AY.exec(ay);
  if (!m) throw new Error(`Geçersiz ay: ${ay}`);
  return [Number(m[1]), Number(m[2])];
}

function gunParcalari(gun: Gun): [number, number, number] {
  const m = GUN.exec(gun);
  if (!m) throw new Error(`Geçersiz gün: ${gun}`);
  const [yil, ay, g] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (g < 1 || g > aydakiGunSayisi(yil, ay)) {
    throw new Error(`Geçersiz gün: ${gun}`);
  }
  return [yil, ay, g];
}

function aydakiGunSayisi(yil: number, ay: number): number {
  return new Date(Date.UTC(yil, ay, 0)).getUTCDate();
}

function ayMetni(yil: number, ay: number): Ay {
  return `${yil}-${String(ay).padStart(2, "0")}`;
}

/** Bir sonraki takvim ayı: "2026-12" → "2027-01". */
export function sonrakiAy(ay: Ay): Ay {
  const [yil, a] = ayParcalari(ay);
  return a === 12 ? ayMetni(yil + 1, 1) : ayMetni(yil, a + 1);
}

/** "2026-12" → "Aralık 2026". */
export function ayAdi(ay: Ay): string {
  const [yil, a] = ayParcalari(ay);
  return `${AY_ADLARI[a - 1]} ${yil}`;
}

/**
 * Ayın sınırları, Europe/Istanbul: ayın 1'i 00:00:00.000 ile son günü
 * 23:59:59.999. Türkiye 2016'dan beri yıl boyu UTC+3'tür (yaz saati yok).
 */
export function ayAraligi(ay: Ay): { baslangic: Date; bitis: Date } {
  const baslangic = new Date(`${ay}-01T00:00:00+03:00`);
  const bitis = new Date(
    new Date(`${sonrakiAy(ay)}-01T00:00:00+03:00`).getTime() - 1,
  );
  return { baslangic, bitis };
}

/** Bir anın düştüğü ay seçilen ay mı (Europe/Istanbul)? */
export function ayinIcindeMi(an: Date, ay: Ay): boolean {
  return istanbulAyi(an) === ay;
}

export interface RaporAyi {
  ay: Ay;
  /** "Aralık 2026" */
  ad: string;
  secilebilir: boolean;
  /** Seçilemeyen ayın yanındaki not: "Bu ay için veri yok". */
  not: string | null;
}

export interface RaporAylariGirdisi {
  /**
   * Verinin toplanmaya başladığı gün ("YYYY-AA-GG", Europe/Istanbul).
   * Bilinmiyorsa (okunamadı ya da hiç veri yok) null.
   */
  veriBaslangici: Gun | null;
  simdi: Date;
  /**
   * Verisi olan aylar. Verilmezse başlangıç ayından içinde bulunulan aya
   * kadar her ayın verisi var sayılır (günlük kopya kesintisiz alınır).
   */
  veriAylari?: ReadonlySet<Ay>;
}

/**
 * Ay seçicinin listesi, en yeni ay üstte. Başlangıç bilinmiyorsa yalnız
 * içinde bulunulan ay, seçilemez olarak listelenir.
 */
export function raporAylari(g: RaporAylariGirdisi): RaporAyi[] {
  const buAy = istanbulAyi(g.simdi);
  if (g.veriBaslangici === null) {
    return [
      {
        ay: buAy,
        ad: ayAdi(buAy),
        secilebilir: false,
        not: BU_AY_ICIN_VERI_YOK,
      },
    ];
  }
  const [yil, ay] = gunParcalari(g.veriBaslangici);
  const ilkAy = ayMetni(yil, ay);
  if (ilkAy > buAy) {
    return [
      {
        ay: buAy,
        ad: ayAdi(buAy),
        secilebilir: false,
        not: BU_AY_ICIN_VERI_YOK,
      },
    ];
  }

  const aylar: RaporAyi[] = [];
  for (let a = ilkAy; a <= buAy; a = sonrakiAy(a)) {
    const veriVar = g.veriAylari ? g.veriAylari.has(a) : true;
    aylar.push({
      ay: a,
      ad: ayAdi(a),
      secilebilir: veriVar,
      not: veriVar ? null : BU_AY_ICIN_VERI_YOK,
    });
  }
  return aylar.reverse();
}

/**
 * Adresteki ?ay= değerinden seçilen ay. Yalnızca listede olan ve seçilebilen
 * ay kabul edilir; değilse null (ay seçilmemiş sayılır).
 */
export function seciliAy(
  parametre: string | string[] | undefined,
  aylar: readonly RaporAyi[],
): Ay | null {
  const deger = Array.isArray(parametre) ? parametre[0] : parametre;
  if (deger === undefined) return null;
  return aylar.find((a) => a.ay === deger && a.secilebilir)?.ay ?? null;
}

/**
 * Bir göstergenin değeri: okunduysa metni, veri gelmediyse yok.
 * `aciklama` değerin nereden alındığı (ör. sprint adı); `degisim` önceki aya
 * göre değişim (E8'de değişimi olan göstergelerde; ötekilerde yok).
 */
export type GostergeOkumasi =
  | { durum: "var"; deger: string; aciklama?: string; degisim?: string }
  | { durum: "yok" };

/** Göstergenin rapordaki metni; veri yoksa "Veri yok" (boş ya da 0 değil). */
export function gostergeMetni(okuma: GostergeOkumasi): string {
  return okuma.durum === "var" ? okuma.deger : VERI_YOK;
}

/** Veri gelmeyen göstergelerin adları, verilen sırayla. */
export function veriOlmayanGostergeler(
  gostergeler: ReadonlyArray<{ ad: string; okuma: GostergeOkumasi }>,
): string[] {
  return gostergeler.filter((g) => g.okuma.durum === "yok").map((g) => g.ad);
}

/**
 * Veri olmayan göstergelerin uyarısı (ekranda uyarı, dosyada raporun
 * başında). Hepsinin verisi varsa null.
 */
export function veriOlmayanUyarisi(adlar: readonly string[]): string | null {
  if (adlar.length === 0) return null;
  return `Şu göstergeler için veri yok: ${adlar.join(", ")}.`;
}

/** "Verinin tarihi: 16.12.2026 20:15"; tarih bilinmiyorsa "bilinmiyor". */
export function veriTarihiMetni(veriTarihi: Date | null): string {
  return `Verinin tarihi: ${veriTarihi ? formatTarihSaat(veriTarihi) : "bilinmiyor"}`;
}

export interface DevamNotu {
  /** "Ay tamamlanmadı" ya da "Sprint devam ediyor". */
  metin: string;
  /** "Verinin tarihi: 16.12.2026 20:15" */
  veriTarihi: string;
}

/**
 * Seçilen ay bitmediyse "Ay tamamlanmadı" ve verinin tarihi; ay bittiyse
 * null. Ay, son günü 23:59:59.999 (Europe/Istanbul) geçince biter.
 */
export function ayDevamNotu(
  ay: Ay,
  simdi: Date,
  veriTarihi: Date | null,
): DevamNotu | null {
  if (simdi.getTime() > ayAraligi(ay).bitis.getTime()) return null;
  return { metin: AY_TAMAMLANMADI, veriTarihi: veriTarihiMetni(veriTarihi) };
}

/**
 * Sprint sürüyorsa (bugün, bitiş günü ya da öncesi) "Sprint devam ediyor" ve
 * verinin tarihi; sprint bittiyse null. Günler Europe/Istanbul.
 */
export function sprintDevamNotu(
  sprint: { bitis: Gun },
  simdi: Date,
  veriTarihi: Date | null,
): DevamNotu | null {
  gunParcalari(sprint.bitis);
  if (istanbulGunu(simdi) > sprint.bitis) return null;
  return {
    metin: SPRINT_DEVAM_EDIYOR,
    veriTarihi: veriTarihiMetni(veriTarihi),
  };
}

/** Ay adının ayrılma eki: "Aralık'tan", "Eylül'den". */
const AY_AYRILMA_EKI = [
  "tan", // Ocak
  "tan", // Şubat
  "tan", // Mart
  "dan", // Nisan
  "tan", // Mayıs
  "dan", // Haziran
  "dan", // Temmuz
  "tan", // Ağustos
  "den", // Eylül
  "den", // Ekim
  "dan", // Kasım
  "tan", // Aralık
] as const;

export interface BaslangicNotu {
  /** "Veri 2 Aralık'tan itibaren" */
  not: string;
  /** Kapsanan tarih aralığı: "2–31 Aralık 2026"; ay sürüyorsa bugüne kadar. */
  aralik: string;
}

/**
 * Verinin ay ortasında başladığı ilk ay için not ve kapsanan aralık. Seçilen
 * ay başlangıç ayı değilse ya da veri ayın 1'inde başladıysa null.
 */
export function baslangicNotu(
  ay: Ay,
  veriBaslangici: Gun | null,
  simdi: Date,
): BaslangicNotu | null {
  if (veriBaslangici === null) return null;
  const [yil, a, ilkGun] = gunParcalari(veriBaslangici);
  if (ayMetni(yil, a) !== ay || ilkGun === 1) return null;

  const ayinSonGunu = aydakiGunSayisi(yil, a);
  const bugun = istanbulGunu(simdi);
  const sonGun = bugun.startsWith(`${ay}-`)
    ? Math.max(ilkGun, Number(bugun.slice(8, 10)))
    : ayinSonGunu;
  const adi = AY_ADLARI[a - 1];
  return {
    not: `Veri ${ilkGun} ${adi}'${AY_AYRILMA_EKI[a - 1]} itibaren`,
    aralik:
      sonGun === ilkGun
        ? `${ilkGun} ${adi} ${yil}`
        : `${ilkGun}–${sonGun} ${adi} ${yil}`,
  };
}

/**
 * Başlangıç notunun tek satırlık metni; ekranda ve rapor dosyasında aynı:
 * "Veri 20 Kasım'dan itibaren · Kapsanan tarih aralığı: 20–30 Kasım 2026".
 */
export function baslangicNotuMetni(n: BaslangicNotu): string {
  return `${n.not} · Kapsanan tarih aralığı: ${n.aralik}`;
}

/** import_log satırından kullanılan alanlar. */
export interface GuncellemeSatiri {
  finished_at: string | null;
  started_at: string;
}

/**
 * Raporun verisinin tarihi: kaynakların son güncellemelerinin en eskisi
 * (raporun hiçbir parçası bundan daha yeni veriye dayanmaz). Satırı olmayan
 * ya da okunamayan kaynak hesaba girmez; hiçbiri yoksa null.
 */
export function raporVeriTarihi(
  satirlar: ReadonlyArray<GuncellemeSatiri | null>,
): Date | null {
  let enEski: Date | null = null;
  for (const satir of satirlar) {
    if (satir === null) continue;
    const an = new Date(satir.finished_at ?? satir.started_at);
    if (Number.isNaN(an.getTime())) continue;
    if (enEski === null || an < enEski) enEski = an;
  }
  return enEski;
}
