import type { AcikUyariOzeti } from "@/components/AcikUyarilar";
import { formatTarih, formatTarihSaat } from "@/lib/tarih";
import { UYARI_TURLERI } from "@/lib/uyari";

// Zil penceresi (195, tuval "Üst bar ile sayfa" · Bildirimler). Veri Uyarılar
// sayfasıyla aynı: son hesaplamanın açık uyarıları (zil.ts). Burada yalnız
// görünüme çeviri var: türün grubu, göreli zaman, değer / eşik çubuğu,
// ayrıntı satırları ve okundu durumu.

/** Tuvaldeki bildirim grupları; simge ve zemin bundan seçilir. */
export type BildirimGrubu =
  "kritik" | "ilerleme" | "destek" | "etkinlik" | "urun";

const GRUPLAR: Readonly<Record<string, BildirimGrubu>> = {
  ekip_kritik: "kritik",
  kritik_devamsizlik: "kritik",
  surekli_dusus: "kritik",
  geriledi: "kritik",
  ekip_geride: "ilerleme",
  ekip_dikkat: "ilerleme",
  ilerleme_yok: "ilerleme",
  donemlik_ilerleme_yok: "ilerleme",
  talep_yanit_bekliyor: "destek",
  dusuk_katilimli_etkinlik: "etkinlik",
  uretim_verisi_eksik: "urun",
  urun_hedefi_gerisinde: "urun",
};

export const GRUP_ADI: Readonly<Record<BildirimGrubu, string>> = {
  kritik: "Kritik",
  ilerleme: "İlerleme",
  destek: "Destek",
  etkinlik: "Etkinlik",
  urun: "Ürün",
};

/** Bilinmeyen tür "ilerleme" sayılır (yeni tür eklenince boş kalmasın). */
export function bildirimGrubu(tur: string): BildirimGrubu {
  return GRUPLAR[tur] ?? "ilerleme";
}

/** Bildirimin başlığı: uyarı türünün adı. */
export function turAdi(tur: string): string {
  return UYARI_TURLERI.find((t) => t.kod === tur)?.ad ?? tur;
}

/** "Ali Uğur - Kritik devamsızlık"; ad okunmadıysa yalnız tür. */
export function bildirimBasligi(u: { tur: string; konu?: { ad: string } }) {
  return u.konu ? `${u.konu.ad} - ${turAdi(u.tur)}` : turAdi(u.tur);
}

const gunBicimi = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Istanbul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function istanbulGunu(t: Date): number {
  const [y, a, g] = gunBicimi.format(t).split("-").map(Number);
  return Date.UTC(y ?? 0, (a ?? 1) - 1, g ?? 1) / 86_400_000;
}

/**
 * Listedeki zaman: "Az önce", "12 dk önce", "3 sa önce", "Dün", sonra tarih
 * (İstanbul saatine göre). `simdi` testte sabitlenir.
 */
export function goreliZaman(iso: string, simdi: Date = new Date()): string {
  const t = new Date(iso);
  const dakika = Math.floor((simdi.getTime() - t.getTime()) / 60_000);
  if (dakika < 1) return "Az önce";
  if (dakika < 60) return `${dakika} dk önce`;
  const gunFarki = istanbulGunu(simdi) - istanbulGunu(t);
  if (gunFarki === 0) return `${Math.floor(dakika / 60)} sa önce`;
  if (gunFarki === 1) return "Dün";
  return formatTarih(t);
}

const sayiBicimi = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

export function sayiYaz(n: number | null): string {
  return n === null ? "—" : sayiBicimi.format(n);
}

/**
 * Ayrıntıdaki çubuk: değerin ve eşiğin yüzde yeri. İkisi de 0–100 arasıysa
 * ölçek 100 (oran); değilse büyük olanın 1,25 katı.
 */
export function cubukOlcegi(
  deger: number,
  esik: number | null,
): { doluluk: number; esikYeri: number | null } {
  const yuzdelik =
    deger >= 0 && deger <= 100 && (esik === null || (esik >= 0 && esik <= 100));
  const ust = yuzdelik ? 100 : Math.max(deger, esik ?? 0, 1) * 1.25;
  const yuzde = (n: number) => Math.min(100, Math.max(0, (n / ust) * 100));
  return {
    doluluk: yuzde(deger),
    esikYeri: esik === null ? null : yuzde(esik),
  };
}

/** Ayrıntı penceresindeki kutular; tür başlıkta, eşik çubukta yazar. */
export function ayrintiSatirlari(
  u: AcikUyariOzeti,
): { ad: string; deger: string }[] {
  return [
    { ad: "İlk görülme", deger: formatTarihSaat(u.ilkGorulme) },
    {
      ad: "Karar",
      deger: u.kararDurumu === "decided" ? "Karar alındı" : "Karar alınmadı",
    },
  ];
}

/** Yalnızca uygulama içi bağlantı ("//" başka siteye gider). */
export function kaynakAdresi(baglanti: string): string | null {
  return baglanti.startsWith("/") && !baglanti.startsWith("//")
    ? baglanti
    : null;
}

// ---- Okundu durumu ----
// Okundu bilgisi bu tarayıcıda tutulur (localStorage); sunucuya yazılmaz.
// Yalnız uyarı kimlikleri saklanır, kişi verisi yok.

export const OKUNAN_ANAHTARI = "pizle.zil.okunan";

export function okunanlariCoz(ham: string | null): Set<string> {
  if (!ham) return new Set();
  try {
    const dizi: unknown = JSON.parse(ham);
    return new Set(
      Array.isArray(dizi)
        ? dizi.filter((x): x is string => typeof x === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}

/** Kapanmış uyarıların kimlikleri atılır; saklanan liste büyümez. */
export function okunanlariBuda(
  okunan: ReadonlySet<string>,
  uyarilar: readonly Pick<AcikUyariOzeti, "id">[],
): Set<string> {
  const acik = new Set(uyarilar.map((u) => u.id));
  return new Set([...okunan].filter((id) => acik.has(id)));
}

export function okunmamisSayisi(
  uyarilar: readonly Pick<AcikUyariOzeti, "id">[],
  okunan: ReadonlySet<string>,
): number {
  return uyarilar.filter((u) => !okunan.has(u.id)).length;
}
