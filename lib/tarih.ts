// Uygulamadaki bütün tarih gösterimleri buradan geçer: her kullanıcıda aynı
// saat diliminde (Europe/Istanbul) ve aynı Türkçe biçimde görünsün diye.
// Sunucunun ya da tarayıcının kendi saat dilimi sonucu değiştirmez.
//
// Örnek çıktılar (2026-11-29T11:30:00Z için):
//   formatTarih(tarih)     → "29 Kasım 2026"
//   formatTarihSaat(tarih) → "29.11.2026 14:30"
//   formatSaat(tarih)      → "14:30"

export type TarihGirdisi = Date | string | number;

const SAAT_DILIMI = "Europe/Istanbul";

const tarihBicimi = new Intl.DateTimeFormat("tr-TR", {
  timeZone: SAAT_DILIMI,
  day: "numeric",
  month: "long",
  year: "numeric",
});

const tarihSaatBicimi = new Intl.DateTimeFormat("tr-TR", {
  timeZone: SAAT_DILIMI,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const saatBicimi = new Intl.DateTimeFormat("tr-TR", {
  timeZone: SAAT_DILIMI,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function tariheCevir(tarih: TarihGirdisi): Date {
  const sonuc = tarih instanceof Date ? tarih : new Date(tarih);
  if (Number.isNaN(sonuc.getTime())) {
    throw new RangeError(`Geçersiz tarih: ${String(tarih)}`);
  }
  return sonuc;
}

/** İstanbul saatine göre gün, ay adı ve yıl: "29 Kasım 2026" */
export function formatTarih(tarih: TarihGirdisi): string {
  return tarihBicimi.format(tariheCevir(tarih));
}

/** İstanbul saatine göre tarih ve 24 saatlik saat: "29.11.2026 14:30" */
export function formatTarihSaat(tarih: TarihGirdisi): string {
  return tarihSaatBicimi.format(tariheCevir(tarih));
}

/** İstanbul saatine göre yalnızca 24 saatlik saat: "14:30" */
export function formatSaat(tarih: TarihGirdisi): string {
  return saatBicimi.format(tariheCevir(tarih));
}

const GUN_METNI = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Takvim günü ("YYYY-AA-GG", lib/devam.ts'teki Gun) yalnızca sayıyla:
 * "29.11.2026". Gün zaten Türkiye saatine göre olduğu için saat dilimi
 * çevrilmez. Tarih seçicide ay adı kullanılmaz (T-36.1, AC-36.1).
 */
export function formatGun(gun: string): string {
  const parca = GUN_METNI.exec(gun);
  if (parca === null) throw new RangeError(`Geçersiz gün: ${gun}`);
  const [, yil, ay, gunu] = parca;
  return `${gunu}.${ay}.${yil}`;
}

const kisaGunBicimi = new Intl.DateTimeFormat("tr-TR", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});

/**
 * Takvim günü ("YYYY-AA-GG") gün ve kısa ay adıyla: "7 Ara". Grafik
 * eksenlerinde hafta başlangıcı için. Gün zaten Türkiye saatine göre olduğu
 * için saat dilimi çevrilmez (UTC'de biçimlenir).
 */
export function formatKisaGun(gun: string): string {
  const parca = GUN_METNI.exec(gun);
  if (parca === null) throw new RangeError(`Geçersiz gün: ${gun}`);
  const [, yil, ay, gunu] = parca;
  return kisaGunBicimi.format(
    new Date(Date.UTC(Number(yil), Number(ay) - 1, Number(gunu))),
  );
}

const AY_ADLARI = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
] as const;

function gunParcalari(gun: string) {
  const parca = GUN_METNI.exec(gun);
  if (parca === null) throw new RangeError(`Geçersiz gün: ${gun}`);
  return {
    yil: Number(parca[1]),
    ay: Number(parca[2]) - 1,
    gun: Number(parca[3]),
  };
}

/**
 * İki takvim gününü ("YYYY-AA-GG") kısa, Türkçe ay adıyla aralık yapar:
 * "16–22 Kasım 2026"; ay değişirse "30 Kasım–6 Aralık 2026"; yıl değişirse
 * "30 Aralık 2026–5 Ocak 2027". Ay adı sabit listeden gelir (tr-TR); gün
 * zaten Türkiye saatine göre olduğu için saat dilimi çevrilmez.
 */
export function formatGunAraligi(baslangic: string, bitis: string): string {
  const b = gunParcalari(baslangic);
  const s = gunParcalari(bitis);
  if (b.yil === s.yil && b.ay === s.ay)
    return `${b.gun}–${s.gun} ${AY_ADLARI[s.ay]} ${s.yil}`;
  if (b.yil === s.yil)
    return `${b.gun} ${AY_ADLARI[b.ay]}–${s.gun} ${AY_ADLARI[s.ay]} ${s.yil}`;
  return `${b.gun} ${AY_ADLARI[b.ay]} ${b.yil}–${s.gun} ${AY_ADLARI[s.ay]} ${s.yil}`;
}
