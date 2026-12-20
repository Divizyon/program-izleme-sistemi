import { oranHesapla, type Gun } from "./devam";
import type { KisiAktifligi } from "./gunluk-aktiflik";

// Günlük aktiflik oranı · E4-T01 (US-1, US-2, US-3)
//
// Kişi ve gün bazındaki aktiflik T-2.2'den gelir (lib/gunluk-aktiflik.ts ·
// gunlukAktifliginiOku); burada yalnızca oran hesaplanır. Oran hesabı yalnızca
// bu dosyadadır. Kuralın yazılı hali docs/kurallar/gunluk-aktiflik-orani.md'de.
//
//   Oran = o gün kayıt bırakan katılımcı sayısı ÷ o gün programa başlamış
//          katılımcı sayısı × 100.
//   Programa başlama günü: katılımcının ekip üyeliklerindeki ("uye") en erken
//          joined_on (Katılımcılar ekranıyla aynı kural; Ortak Veri'de ayrı bir
//          başlangıç alanı yok).
//   Devre dışı katılımcı (ortak.users.is_active = false, T-19.1) ne paya ne
//          paydaya girer.
//   Eşleşmeyen kayıt (ortak listede olmayan kişi) ekip sayılarına girmez;
//          yalnızca program genelinin kişi sayısına girer. Paydada yoktur.
//   Kaydı olmayan program günü 0; henüz gelmemiş program günü boş (null).

export interface EkipUyeligi {
  ekipId: string;
  /** joined_on; o gün ekiptedir. */
  giris: Gun;
  /** left_on; o gün artık ekipte değildir. Hâlâ ekipteyse null. */
  cikis: Gun | null;
}

export interface OranKatilimcisi {
  /** ortak.users.id; Günlük'teki kullanıcı kimliğiyle aynı. */
  id: string;
  /** Devre dışı değilse true (ortak.users.is_active). */
  etkin: boolean;
  /** "uye" rolündeki ekip üyelikleri. */
  uyelikler: readonly EkipUyeligi[];
}

export interface OranGirdisi {
  /** Bugünkü programın günleri. */
  programGunleri: readonly Gun[];
  /** Türkiye günü. */
  bugun: Gun;
  katilimcilar: readonly OranKatilimcisi[];
  /** T-2.2'nin kişi bazındaki aktifliği (yalnızca program günleri). */
  kisiler: readonly KisiAktifligi[];
}

export interface OranGunu {
  gun: Gun;
  /** Henüz gelmemiş program günü. */
  gelecek: boolean;
  /** O gün kayıt bırakan kişi sayısı; gelecek günde null. */
  kisiSayisi: number | null;
  /** O gün programa başlamış (ve kapsamdaki) katılımcı sayısı; gelecek günde null. */
  payda: number | null;
  /** Oran (0–100); gelecek günde ya da payda 0 ise null. */
  oran: number | null;
}

export interface EkipGunOrani {
  ekipId: string;
  /** O gün ekipte olan, programa başlamış etkin üye sayısı. */
  uyeSayisi: number;
  /** Bunlardan o gün kayıt bırakan. */
  kisiSayisi: number;
  oran: number | null;
}

/** Programa başlama günü: en erken üyelik girişi; üyeliği yoksa null. */
export function baslangicGunu(k: OranKatilimcisi): Gun | null {
  let ilk: Gun | null = null;
  for (const u of k.uyelikler) if (ilk === null || u.giris < ilk) ilk = u.giris;
  return ilk;
}

function uyelikGecerli(u: EkipUyeligi, gun: Gun): boolean {
  return u.giris <= gun && (u.cikis === null || gun < u.cikis);
}

/** Katılımcı o gün (varsa) seçili ekiplerden birinde mi? */
function ekipteMi(
  k: OranKatilimcisi,
  gun: Gun,
  ekipler: ReadonlySet<string> | null,
): boolean {
  // Program genelinde de o gün geçerli bir üyelik gerekir: ekipten
  // ayrılmış kişi paydaya girmez (Beyin QA, 20 Aralık).
  return k.uyelikler.some(
    (u) => (ekipler === null || ekipler.has(u.ekipId)) && uyelikGecerli(u, gun),
  );
}

/** Katılımcı o gün paydaya girer mi? */
function paydadaMi(
  k: OranKatilimcisi,
  gun: Gun,
  ekipler: ReadonlySet<string> | null,
): boolean {
  if (!k.etkin) return false;
  const baslangic = baslangicGunu(k);
  return baslangic !== null && baslangic <= gun && ekipteMi(k, gun, ekipler);
}

/** Kişi → aktif olduğu günler. */
function aktifGunler(
  kisiler: readonly KisiAktifligi[],
): Map<string, ReadonlySet<Gun>> {
  return new Map(kisiler.map((k) => [k.kullaniciId, new Set(k.gunler)]));
}

/**
 * Program günlerine göre kişi sayısı ve oran, eskiden yeniye (US-1).
 * `ekipler` verilirse göstergeler o ekiplere daralır: yalnızca o gün o
 * ekiplerde olan katılımcılar sayılır, eşleşmeyen kayıt girmez (US-2).
 */
export function gunlukOranlar(
  girdi: OranGirdisi,
  ekipler: ReadonlySet<string> | null = null,
): OranGunu[] {
  const aktif = aktifGunler(girdi.kisiler);
  const katilimciKimlikleri = new Set(girdi.katilimcilar.map((k) => k.id));
  // Eşleşmeyen kişi: ortak listede yok; yalnızca program genelinde sayılır.
  const eslesmeyenler = girdi.kisiler.filter(
    (k) => !k.eslesti && !katilimciKimlikleri.has(k.kullaniciId),
  );

  return [...new Set(girdi.programGunleri)].sort().map((gun) => {
    if (gun > girdi.bugun) {
      return { gun, gelecek: true, kisiSayisi: null, payda: null, oran: null };
    }
    let payda = 0;
    let kisiSayisi = 0;
    for (const k of girdi.katilimcilar) {
      if (!paydadaMi(k, gun, ekipler)) continue;
      payda++;
      if (aktif.get(k.id)?.has(gun)) kisiSayisi++;
    }
    if (ekipler === null) {
      kisiSayisi += eslesmeyenler.filter((k) => k.gunler.includes(gun)).length;
    }
    return {
      gun,
      gelecek: false,
      kisiSayisi,
      payda,
      oran: oranHesapla(kisiSayisi, payda),
    };
  });
}

/** Seçilen günde her ekibin üye sayısı, kayıt bırakan sayısı ve oranı (US-2). */
export function ekipGunOranlari(
  girdi: OranGirdisi,
  ekipKimlikleri: readonly string[],
  gun: Gun,
): EkipGunOrani[] {
  const aktif = aktifGunler(girdi.kisiler);
  return ekipKimlikleri.map((ekipId) => {
    const kapsam = new Set([ekipId]);
    let uyeSayisi = 0;
    let kisiSayisi = 0;
    for (const k of girdi.katilimcilar) {
      if (!paydadaMi(k, gun, kapsam)) continue;
      uyeSayisi++;
      if (aktif.get(k.id)?.has(gun)) kisiSayisi++;
    }
    return {
      ekipId,
      uyeSayisi,
      kisiSayisi,
      oran: oranHesapla(kisiSayisi, uyeSayisi),
    };
  });
}

/**
 * Tarih aralığında gün başına ortalama oran: aralıktaki gerçekleşmiş program
 * günlerinin oranlarının ortalaması. Oranı olmayan gün (payda 0) ortalamaya
 * girmez; hiç oran yoksa null (US-2).
 */
export function ortalamaOran(
  gunler: readonly OranGunu[],
  baslangic: Gun,
  bitis: Gun,
): number | null {
  const oranlar = gunler
    .filter((g) => g.gun >= baslangic && g.gun <= bitis && g.oran !== null)
    .map((g) => g.oran as number);
  if (oranlar.length === 0) return null;
  return oranlar.reduce((a, b) => a + b, 0) / oranlar.length;
}
