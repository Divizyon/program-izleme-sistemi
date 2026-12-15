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
