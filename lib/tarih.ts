// Uygulamadaki bütün tarih gösterimleri buradan geçer: her kullanıcıda aynı
// saat diliminde (Europe/Istanbul) ve aynı Türkçe biçimde görünsün diye.
// Sunucunun ya da tarayıcının kendi saat dilimi sonucu değiştirmez.
//
// Örnek çıktılar (2026-11-29T11:30:00Z için):
//   formatTarih(tarih)     → "29 Kasım 2026"
//   formatTarihSaat(tarih) → "29.11.2026 14:30"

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
