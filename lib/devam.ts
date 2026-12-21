// Ortak devam (katılım oranı) hesaplama kuralı · T-20.0
//
// US-20, 21, 22, 23, 27, 30, 31, 33, 34, 36 ve 39 oranı buradan hesaplar;
// kuralın yazılı hali docs/kurallar/devam-hesaplama.md'de.
//
// Özet (PO kararları: dört durum 5 Aralık 2026, etkinlik bazı 6 Aralık 2026):
//   Katılım etkinlik bazındadır ve Dijital Günlük'ten okunur
//   (gunluk.pizle_gunluk_katilim_v1; okuma lib/gunluk-katilim.ts).
//   Katılım durumu dört değer alır:
//     Katıldı (attended) ve Online (online) katıldı sayılır: paya ve paydaya girer.
//     Katılmadı (absent) ve Mazeretli (excused) katılmadı sayılır: yalnızca paydaya girer.
//   Bireysel oran  = katıldığı etkinlik / (sayılan etkinlik − Kayıt eksik) × 100
//   Ekip ortalaması = aktif üyelerin Katıldı toplamı / aktif üyelerin paydaları toplamı × 100
//   Yalnızca gerçekleşmiş etkinlikler, katılımcının programa başladığı günden
//   (ortak.squad_members.joined_on) sonraki etkinlikler, aktif katılımcılar ve
//   bir katılımcıyla eşleşmiş kayıtlar sayılır.
//   Kaydı olmayan etkinlik Katılmadı'dır; kaynağın o etkinlik için başarılı
//   senkronu yoksa etkinlik Kayıt eksik olur ve paydaya girmez.
//   Hafta Pazartesi–Pazar, Türkiye saati (Europe/Istanbul).
//
// Geçiş: Program günü bazındaki eski hesap (bireyselDevam, ekipDevami) yalnızca
// henüz etkinlik bazına geçmemiş ekranlar (T-21.1, T-23.1) için duruyor; onlar
// geçince kaldırılır. Yeni kod etkinlik bazındaki fonksiyonları kullanır.
//
// Günler her yerde Türkiye saatine göre "YYYY-AA-GG" metni olarak taşınır.

import type { DevamSayilari } from "@/lib/devam-sayilari";

export type Gun = string;

/**
 * Kaydın durumu; değerler gunluk.pizle_gunluk_katilim_v1.status ile aynı.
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
  /** Katıldı sayılan etkinlikler (eski hesapta günler): Katıldı + Online. */
  katildi: number;
  /** Katılmadı sayılan etkinlikler (eski hesapta günler): Katılmadı + Mazeretli (kaydı olmayanlar dahil). */
  katilmadi: number;
  /** katildi'nin içindeki Online sayısı. */
  online: number;
  /** katilmadi'nin içindeki Mazeretli sayısı. */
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

/**
 * Bir katılımcının devam oranı, program günü bazında.
 * Geçiş dönemi: yeni kod bireyselEtkinlikDevami'ni kullanır.
 */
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

/**
 * Bir ekibin ortalama devamı, program günü bazında: yalnızca aktif üyeler sayılır.
 * Geçiş dönemi: yeni kod ekipEtkinlikDevami'ni kullanır.
 */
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

// ── Etkinlik bazında devam (PO kararı, 6 Aralık 2026) ──────────────────────

/** Katılım alınan bir etkinlik (Günlük). Duyuru gibi etkinlikler buraya gelmez. */
export interface Etkinlik {
  id: string;
  /** Etkinliğin günü, Türkiye saatiyle "YYYY-AA-GG". */
  gun: Gun;
  /** Kaynağın bu etkinlik için başarılı senkronu var mı? Yoksa kaydı olmayan "Kayıt eksik" olur. */
  senkronBasarili: boolean;
}

export interface EtkinlikKaydi {
  /** Eşleşmemiş kayıtta null; bu kayıtlar sayılmaz. */
  katilimciId: string | null;
  etkinlikId: string;
  durum: KayitDurumu;
}

export interface EtkinlikDevamGirdisi {
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
  /**
   * Varsa sayılar divizyon-veri'den gelir (izleme.gunluk_devam_sayilari,
   * lib/devam-sayilari.ts) ve kayitlar kullanılmaz; ekranların yolu bu.
   */
  sayilar?: DevamSayilari;
  /** Hesabın yapıldığı gün; bundan sonraki etkinlikler gerçekleşmemiştir. */
  bugun: Gun;
}

/** Ekip ortalaması için üye: programa başladığı gün de gerekir. */
export interface EtkinlikKatilimcisi extends Katilimci {
  /** Programa başladığı gün (ortak.squad_members.joined_on); o günkü etkinlik sayılır. */
  baslangic: Gun;
}

const GECERLI_DURUMLAR: ReadonlySet<string> = new Set<KayitDurumu>([
  "attended",
  "absent",
  "excused",
  "online",
]);

/**
 * Katılımcının etkinlik → durum haritası. Dört değer dışındaki durumlar
 * sayılmaz. Aynı etkinlik için birden çok kayıt tek etkinlik sayılır; biri
 * katıldı sayılıyorsa etkinlik katıldı sayılır.
 */
function etkinlikKayitHaritasi(
  kayitlar: readonly EtkinlikKaydi[],
  katilimciId: string,
): Map<string, KayitDurumu> {
  const harita = new Map<string, KayitDurumu>();
  for (const kayit of kayitlar) {
    if (kayit.katilimciId !== katilimciId) continue;
    if (!GECERLI_DURUMLAR.has(kayit.durum)) continue;
    const onceki = harita.get(kayit.etkinlikId);
    if (onceki !== undefined && katildiSayilir(onceki)) continue;
    harita.set(kayit.etkinlikId, kayit.durum);
  }
  return harita;
}

/**
 * Bir katılımcının etkinlik bazında devamı. baslangic: programa başladığı gün
 * (joined_on); o günkü etkinlik sayılır, öncekiler sayılmaz. Gerçekleşmemiş
 * (bugünden sonraki) etkinlikler sayılmaz.
 */
export function bireyselEtkinlikDevami(
  katilimciId: string,
  baslangic: Gun,
  girdi: EtkinlikDevamGirdisi,
): DevamSonucu {
  gunuDogrula(baslangic);
  gunuDogrula(girdi.bugun);
  if (girdi.sayilar) {
    const s = girdi.sayilar.al(
      katilimciId,
      baslangic,
      girdi.etkinlikler,
      girdi.bugun,
    );
    return { ...s, kayitEksik: 0, oran: oranHesapla(s.katildi, s.payda) };
  }
  const harita = etkinlikKayitHaritasi(girdi.kayitlar, katilimciId);
  const gorulen = new Set<string>();

  let katildi = 0;
  let katilmadi = 0;
  let online = 0;
  let mazeretli = 0;
  let kayitEksik = 0;
  for (const etkinlik of girdi.etkinlikler) {
    if (gorulen.has(etkinlik.id)) continue;
    gorulen.add(etkinlik.id);
    gunuDogrula(etkinlik.gun);
    if (etkinlik.gun > girdi.bugun || etkinlik.gun < baslangic) continue;

    const durum = gunDurumu(harita.get(etkinlik.id), etkinlik.senkronBasarili);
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

/** Etkinlik detayında bir etkinliğin sonucu; gerçekleşmemiş etkinlik "gelecek". */
export type EtkinlikSonucu = GunDurumu | "gelecek";

export interface EtkinlikSonucSatiri {
  etkinlikId: string;
  gun: Gun;
  sonuc: EtkinlikSonucu;
}

/**
 * Bir katılımcının etkinlik etkinlik sonuçları (katılım detayı, T-22.1).
 * bireyselEtkinlikDevami ile aynı kural: programa başlamadan önceki
 * etkinlikler listeye girmez; gerçekleşmiş etkinlik dört durumdan biri ya da
 * Kayıt eksik, gelecek etkinlik "gelecek" (etiketsiz). Aynı etkinlik bir kez
 * yer alır; sıra girdi sırasıdır (çağıran tarihe göre sıralar).
 */
export function bireyselEtkinlikSonuclari(
  katilimciId: string,
  baslangic: Gun,
  girdi: EtkinlikDevamGirdisi,
): EtkinlikSonucSatiri[] {
  gunuDogrula(baslangic);
  gunuDogrula(girdi.bugun);
  const harita = etkinlikKayitHaritasi(girdi.kayitlar, katilimciId);
  const gorulen = new Set<string>();
  const satirlar: EtkinlikSonucSatiri[] = [];
  for (const etkinlik of girdi.etkinlikler) {
    if (gorulen.has(etkinlik.id)) continue;
    gorulen.add(etkinlik.id);
    gunuDogrula(etkinlik.gun);
    if (etkinlik.gun < baslangic) continue;
    satirlar.push({
      etkinlikId: etkinlik.id,
      gun: etkinlik.gun,
      sonuc:
        etkinlik.gun > girdi.bugun
          ? "gelecek"
          : gunDurumu(harita.get(etkinlik.id), etkinlik.senkronBasarili),
    });
  }
  return satirlar;
}

/**
 * Bir ekibin etkinlik bazında ortalama devamı: yalnızca aktif üyeler sayılır;
 * her üye kendi başlangıç gününden sonraki etkinliklerle girer. Oran üyelerin
 * oranlarının ortalaması değil, Katıldı toplamı / paydalar toplamıdır.
 */
export function ekipEtkinlikDevami(
  uyeler: readonly EtkinlikKatilimcisi[],
  girdi: EtkinlikDevamGirdisi,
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
    const sonuc = bireyselEtkinlikDevami(uye.id, uye.baslangic, girdi);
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
