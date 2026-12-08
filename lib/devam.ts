// Ortak devam (katılım oranı) hesaplama kuralı · T-20.0
//
// US-20, 21, 22, 23, 27, 30, 31, 33, 34, 36 ve 39 oranı buradan hesaplar;
// kuralın yazılı hali docs/kurallar/devam-hesaplama.md'de.
//
// Özet:
//   Katılım durumu dört değer alır (PO kararı, 5 Aralık 2026):
//     Katıldı (attended) ve Online (online) katıldı sayılır: paya ve paydaya girer.
//     Katılmadı (absent) ve Mazeretli (excused) katılmadı sayılır: yalnızca paydaya girer.
//   Bireysel oran  = Katıldı / (program günü − Kayıt eksik) × 100
//   Ekip ortalaması = aktif üyelerin Katıldı toplamı / aktif üyelerin paydaları toplamı × 100
//                     (Kayıt eksik gün yoksa payda = aktif üye sayısı × program günü)
//   Yalnızca gerçekleşmiş program günleri, aktif (pasif olmayan) katılımcılar ve
//   bir katılımcıyla eşleşmiş kayıtlar sayılır.
//   Kaydı olmayan gün Katılmadı'dır; kaynağın o gün başarılı senkronu yoksa
//   gün Kayıt eksik olur ve paydaya girmez.
//   Hafta Pazartesi–Pazar, Türkiye saati (Europe/Istanbul).
//
// Günler her yerde Türkiye saatine göre "YYYY-AA-GG" metni olarak taşınır.

export type Gun = string;

/**
 * Kaydın durumu; değerler izleme.attendance.status kısıtındaki kodlarla aynı.
 * attended · Katıldı, absent · Katılmadı, excused · Mazeretli, online · Online.
 */
export type KayitDurumu = "attended" | "absent" | "excused" | "online";
export type GunDurumu = KayitDurumu | "kayit_eksik";

/** Devam oranında katıldı sayılan durumlar: Katıldı ve Online. */
const KATILDI_SAYILAN: ReadonlySet<KayitDurumu> = new Set([
  "attended",
  "online",
]);

/** Durum devam oranında katıldı mı sayılır? Mazeretli katılmadı sayılır. */
export function katildiSayilir(durum: GunDurumu): boolean {
  return durum !== "kayit_eksik" && KATILDI_SAYILAN.has(durum);
}

export interface DevamKaydi {
  /** Eşleşmemiş kayıtta null; bu kayıtlar sayılmaz. */
  katilimciId: string | null;
  gun: Gun;
  durum: KayitDurumu;
}

export interface Katilimci {
  id: string;
  /** Pasif katılımcı ekip ortalamasına girmez. */
  aktif: boolean;
}

export interface DevamGirdisi {
  /** Programın gün listesi; bugünden sonraki günler hesaba katılmaz. */
  programGunleri: readonly Gun[];
  /** Kaynağın başarılı senkron yaptığı günler. */
  basariliSenkronGunleri: ReadonlySet<Gun>;
  kayitlar: readonly DevamKaydi[];
  /** Hesabın yapıldığı gün (Türkiye saati). Bu güne kadarki günler gerçekleşmiş sayılır. */
  bugun: Gun;
}

export interface DevamSonucu {
  /** Katıldı sayılan günler: Katıldı + Online. */
  katildi: number;
  /** Katılmadı sayılan günler: Katılmadı + Mazeretli (kaydı olmayan günler dahil). */
  katilmadi: number;
  /** katildi'nin içindeki Online günler. */
  online: number;
  /** katilmadi'nin içindeki Mazeretli günler. */
  mazeretli: number;
  kayitEksik: number;
  /** Oranın paydası: Katıldı + Katılmadı. */
  payda: number;
  /** 0–100 arası oran; payda 0 ise null ("—" gösterilir). */
  oran: number | null;
}

export interface EkipDevamSonucu extends DevamSonucu {
  aktifUyeSayisi: number;
}

const GUN_BICIMI = /^\d{4}-\d{2}-\d{2}$/;

function gunuDogrula(gun: Gun): Gun {
  if (!GUN_BICIMI.test(gun)) {
    throw new RangeError(`Gün "YYYY-AA-GG" biçiminde olmalı: ${gun}`);
  }
  return gun;
}

/** Bir günün sonucu: varsa eşleşmiş kayıt, yoksa senkrona göre Katılmadı ya da Kayıt eksik. */
export function gunDurumu(
  kayit: KayitDurumu | undefined,
  senkronBasarili: boolean,
): GunDurumu {
  if (kayit) return kayit;
  return senkronBasarili ? "absent" : "kayit_eksik";
}

/** Gerçekleşmiş program günleri: tekrarsız, bugün dahil, gelecek hariç. */
export function gerceklesmisGunler(
  programGunleri: readonly Gun[],
  bugun: Gun,
): Gun[] {
  gunuDogrula(bugun);
  const gunler = new Set(programGunleri.map(gunuDogrula));
  return [...gunler].filter((gun) => gun <= bugun).sort();
}

/** pay / payda × 100; payda 0 ise null. */
export function oranHesapla(pay: number, payda: number): number | null {
  if (payda <= 0) return null;
  return (pay / payda) * 100;
}

/**
 * Katılımcının günlük kayıtlarını gün → durum haritasına çevirir.
 * Aynı gün için birden çok kayıt tek gün sayılır; biri katıldı sayılıyorsa
 * (Katıldı ya da Online) gün katıldı sayılır.
 */
function kayitHaritasi(
  kayitlar: readonly DevamKaydi[],
  katilimciId: string,
): Map<Gun, KayitDurumu> {
  const harita = new Map<Gun, KayitDurumu>();
  for (const kayit of kayitlar) {
    if (kayit.katilimciId !== katilimciId) continue;
    const onceki = harita.get(kayit.gun);
    if (onceki !== undefined && katildiSayilir(onceki)) continue;
    harita.set(kayit.gun, kayit.durum);
  }
  return harita;
}

/** Bir katılımcının devam oranı. */
export function bireyselDevam(
  katilimciId: string,
  girdi: DevamGirdisi,
): DevamSonucu {
  const gunler = gerceklesmisGunler(girdi.programGunleri, girdi.bugun);
  const harita = kayitHaritasi(girdi.kayitlar, katilimciId);

  let katildi = 0;
  let katilmadi = 0;
  let online = 0;
  let mazeretli = 0;
  let kayitEksik = 0;
  for (const gun of gunler) {
    const durum = gunDurumu(
      harita.get(gun),
      girdi.basariliSenkronGunleri.has(gun),
    );
    if (durum === "kayit_eksik") kayitEksik++;
    else if (katildiSayilir(durum)) katildi++;
    else katilmadi++;
    if (durum === "online") online++;
    if (durum === "excused") mazeretli++;
  }

  const payda = katildi + katilmadi;
  return {
    katildi,
    katilmadi,
    online,
    mazeretli,
    kayitEksik,
    payda,
    oran: oranHesapla(katildi, payda),
  };
}

/** Bir ekibin ortalama devamı: yalnızca aktif üyeler sayılır. */
export function ekipDevami(
  uyeler: readonly Katilimci[],
  girdi: DevamGirdisi,
): EkipDevamSonucu {
  const aktifler = [
    ...new Map(uyeler.filter((u) => u.aktif).map((u) => [u.id, u])).values(),
  ];

  const toplam = {
    katildi: 0,
    katilmadi: 0,
    online: 0,
    mazeretli: 0,
    kayitEksik: 0,
    payda: 0,
  };
  for (const uye of aktifler) {
    const sonuc = bireyselDevam(uye.id, girdi);
    toplam.katildi += sonuc.katildi;
    toplam.katilmadi += sonuc.katilmadi;
    toplam.online += sonuc.online;
    toplam.mazeretli += sonuc.mazeretli;
    toplam.kayitEksik += sonuc.kayitEksik;
    toplam.payda += sonuc.payda;
  }

  return {
    ...toplam,
    aktifUyeSayisi: aktifler.length,
    oran: oranHesapla(toplam.katildi, toplam.payda),
  };
}

const oranBicimi = new Intl.NumberFormat("tr-TR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Ekranda gösterim: 77.777… → "%77,8"; null → "—". */
export function formatOran(oran: number | null): string {
  if (oran === null) return "—";
  return oranBicimi.format(oran / 100);
}

const gunBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Bir anın Türkiye saatine göre günü: "YYYY-AA-GG". */
export function istanbulGunu(an: Date): Gun {
  if (Number.isNaN(an.getTime())) {
    throw new RangeError("Geçersiz tarih");
  }
  return gunBicimi.format(an);
}

/** Güne gün ekler (eksi değer geri gider): gunEkle("2026-12-07", -7) → "2026-11-30". */
export function gunEkle(gun: Gun, adet: number): Gun {
  const [y, a, g] = gunuDogrula(gun).split("-").map(Number);
  return new Date(Date.UTC(y, a - 1, g + adet)).toISOString().slice(0, 10);
}

/** Günün içinde bulunduğu hafta: Pazartesi–Pazar. */
export function haftaAraligi(gun: Gun): { baslangic: Gun; bitis: Gun } {
  const [y, a, g] = gunuDogrula(gun).split("-").map(Number);
  const haftaGunu = new Date(Date.UTC(y, a - 1, g)).getUTCDay(); // 0 = Pazar
  const pazartesiyeUzaklik = (haftaGunu + 6) % 7;
  const baslangic = gunEkle(gun, -pazartesiyeUzaklik);
  return { baslangic, bitis: gunEkle(baslangic, 6) };
}
