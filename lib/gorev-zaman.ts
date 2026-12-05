// Görevin bitiş tarihi ve zaman tahmini · T-7.1
//
// ClickUp'tan gelen bitiş tarihini (due_date) ve zaman tahminini
// (time_estimate) görev tablosuna yazılacak biçime çevirir. Aktarım fonksiyonu
// (T-5.3) her görev için gorevZamanAlanlari()'nı çağırır.
// Kuralın yazılı hali docs/kurallar/gorev-zaman-alanlari.md'de.
//
// Özet:
//   Bitiş tarihi: UTC milisaniye → Türkiye saatiyle tarih ve saat
//                 ("2026-12-10T01:00:00+03:00"); önceki güne kaymaz.
//   Zaman tahmini: milisaniye → dakika (2 saat 30 dakika → 150).
//   ClickUp'ta girilmemiş değer null kalır; 0 yazılmaz, ortalamaya girmez.

const SAAT_DILIMI = "Europe/Istanbul";
const DAKIKA_MS = 60 * 1000;

/** ClickUp bu alanları sayı ya da sayı içeren metin olarak gönderebilir. */
export type ClickUpMilisaniye = number | string | null | undefined;

export interface ClickUpZamanAlanlari {
  due_date?: ClickUpMilisaniye;
  time_estimate?: ClickUpMilisaniye;
}

export interface GorevZamanKolonlari {
  /** Türkiye saatiyle ISO tarih ve saat; girilmemişse null. */
  bitis_tarihi: string | null;
  /** Dakika; girilmemişse null. */
  zaman_tahmini_dk: number | null;
}

const parcaBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: SAAT_DILIMI,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

/** Boş değer null döner; sayı değilse hata verir. */
function milisaniyeOku(deger: ClickUpMilisaniye, alan: string): number | null {
  if (deger === null || deger === undefined || deger === "") return null;
  const sayi = typeof deger === "number" ? deger : Number(deger);
  if (!Number.isFinite(sayi) || sayi < 0) {
    throw new RangeError(
      `${alan} geçerli bir milisaniye değil: ${String(deger)}`,
    );
  }
  return sayi;
}

function ikiHane(n: number): string {
  return String(Math.abs(n)).padStart(2, "0");
}

/**
 * ClickUp bitiş tarihini Türkiye saatine göre tarih ve saat olarak döner:
 * 1796853600000 → "2026-12-10T01:00:00+03:00". Girilmemişse null.
 */
export function bitisTarihiCevir(dueDate: ClickUpMilisaniye): string | null {
  const ms = milisaniyeOku(dueDate, "due_date");
  if (ms === null) return null;

  const p = Object.fromEntries(
    parcaBicimi.formatToParts(new Date(ms)).map((x) => [x.type, x.value]),
  );
  const yerel = `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`;
  const farkDk = Math.round((Date.parse(`${yerel}Z`) - ms) / DAKIKA_MS);
  const isaret = farkDk < 0 ? "-" : "+";
  const ofset = `${isaret}${ikiHane(Math.trunc(farkDk / 60))}:${ikiHane(farkDk % 60)}`;
  return `${yerel}${ofset}`;
}

/** ClickUp zaman tahminini dakikaya çevirir: 9000000 → 150. Girilmemişse null. */
export function zamanTahminiDakika(
  timeEstimate: ClickUpMilisaniye,
): number | null {
  const ms = milisaniyeOku(timeEstimate, "time_estimate");
  return ms === null ? null : Math.round(ms / DAKIKA_MS);
}

/** Aktarımın görev satırına yazacağı iki kolon. */
export function gorevZamanAlanlari(
  gorev: ClickUpZamanAlanlari,
): GorevZamanKolonlari {
  return {
    bitis_tarihi: bitisTarihiCevir(gorev.due_date),
    zaman_tahmini_dk: zamanTahminiDakika(gorev.time_estimate),
  };
}

/**
 * Ortalama zaman tahmini (dakika). Tahmini boş olan görevler hesaba girmez,
 * sıfır sayılmaz. Hiç tahmin yoksa null. (SQL'deki AVG ile aynı davranış.)
 */
export function ortalamaZamanTahmini(
  dakikalar: readonly (number | null)[],
): number | null {
  const dolu = dakikalar.filter((d): d is number => d !== null);
  if (dolu.length === 0) return null;
  return dolu.reduce((a, b) => a + b, 0) / dolu.length;
}
