import { gunEkle, istanbulGunu, type Gun } from "@/lib/devam";
import { formatGun, formatTarihSaat } from "@/lib/tarih";

// Erişim kayıtları listesi: süzgeç, sayfalama ve satır modeli (E5-T09,
// US-5.5.3). Saf mantık; okuma veri.ts'te. Kural:
// docs/kurallar/kisi-duzeyi-erisim.md.

/** Sayfa başına kayıt; liste en yeni kayıttan başlar. */
export const SAYFA_BOYUTU = 50;

/** Katılımcı aramasının en fazla bu kadar katılımcıyla eşleşmesine bakılır. */
export const KATILIMCI_ARAMA_SINIRI = 50;

export const ARAMA_EN_COK_KARAKTER = 60;

/** Adresten gelen süzgeç parametreleri. */
export type SorguParametreleri = Readonly<
  Record<string, string | string[] | undefined>
>;

export interface ErisimSuzgeci {
  /** İlk gün (dahil), Türkiye günü; boşsa sınırsız. */
  baslangic: Gun | null;
  /** Son gün (dahil), Türkiye günü; boşsa sınırsız. */
  bitis: Gun | null;
  /** Görüntülenen katılımcının adında aranan metin; boşsa hepsi. */
  katilimci: string;
  /** 1'den başlar. */
  sayfa: number;
  /** Süzgeçte düzeltilen ya da yok sayılan değer varsa kullanıcıya söylenen uyarı. */
  uyari: string | null;
}

export const TARIH_UYARISI =
  "Başlangıç günü bitiş gününden sonra olamaz; tarih süzgeci uygulanmadı.";

const GUN = /^\d{4}-\d{2}-\d{2}$/;

function tek(d: string | string[] | undefined): string {
  return (Array.isArray(d) ? d[0] : d)?.trim() ?? "";
}

/** "YYYY-AA-GG" biçiminde ve takvimde var olan gün; değilse null. */
function gunuOku(d: string | string[] | undefined): Gun | null {
  const metin = tek(d);
  if (!GUN.test(metin)) return null;
  const [y, a, g] = metin.split(/-/).map(Number);
  const t = new Date(Date.UTC(y, a - 1, g));
  const gecerli =
    t.getUTCFullYear() === y &&
    t.getUTCMonth() === a - 1 &&
    t.getUTCDate() === g;
  return gecerli ? metin : null;
}

/**
 * Arama metnini temizler: PostgREST süzgeç söz dizimini bozan ya da joker
 * olan karakterler atılır, boşluklar teke iner, uzunluk sınırlanır.
 */
export function aramaMetniniTemizle(girdi: string): string {
  return girdi
    .replace(/[%_*,()\\"'`;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, ARAMA_EN_COK_KARAKTER);
}

/** Aramanın sözcükleri; her sözcük ad ya da soyadda geçmelidir. */
export function aramaSozcukleri(metin: string): string[] {
  return aramaMetniniTemizle(metin).split(" ").filter(Boolean);
}

export function suzgeciOku(p: SorguParametreleri): ErisimSuzgeci {
  let baslangic = gunuOku(p.baslangic);
  let bitis = gunuOku(p.bitis);
  let uyari: string | null = null;
  if (baslangic !== null && bitis !== null && baslangic > bitis) {
    baslangic = null;
    bitis = null;
    uyari = TARIH_UYARISI;
  }
  const sayfa = Number.parseInt(tek(p.sayfa), 10);
  return {
    baslangic,
    bitis,
    katilimci: aramaMetniniTemizle(tek(p.katilimci)),
    sayfa: Number.isSafeInteger(sayfa) && sayfa >= 1 ? sayfa : 1,
    uyari,
  };
}

/**
 * Süzgecin zaman aralığı: başlangıç gününün 00:00'ından (Türkiye) bitiş
 * gününden sonraki günün 00:00'ına kadar [alt, ust). Boş uç null.
 */
export function zamanAraligi(s: Pick<ErisimSuzgeci, "baslangic" | "bitis">): {
  alt: string | null;
  ust: string | null;
} {
  const an = (gun: Gun) => new Date(`${gun}T00:00:00+03:00`).toISOString();
  return {
    alt: s.baslangic === null ? null : an(s.baslangic),
    ust: s.bitis === null ? null : an(gunEkle(s.bitis, 1)),
  };
}

/** Sayfanın PostgREST aralığı: [ilk, son] dahil, 0'dan başlar. */
export function sayfaAraligi(sayfa: number): { ilk: number; son: number } {
  const ilk = (sayfa - 1) * SAYFA_BOYUTU;
  return { ilk, son: ilk + SAYFA_BOYUTU - 1 };
}

export function sayfaSayisi(toplam: number): number {
  return Math.max(1, Math.ceil(toplam / SAYFA_BOYUTU));
}

/** Adres sorgusu: yalnızca dolu süzgeçler; ilk sayfa yazılmaz. */
export function sorguMetni(
  s: Pick<ErisimSuzgeci, "baslangic" | "bitis" | "katilimci">,
  sayfa: number,
): string {
  const q = new URLSearchParams();
  if (s.baslangic) q.set("baslangic", s.baslangic);
  if (s.bitis) q.set("bitis", s.bitis);
  if (s.katilimci) q.set("katilimci", s.katilimci);
  if (sayfa > 1) q.set("sayfa", String(sayfa));
  const metin = q.toString();
  return metin === "" ? "" : `?${metin}`;
}

/* ------------------------------------------------------------ Satır modeli */

/** İzleme.participant_access_log'un ekranın okuduğu kolonları. */
export interface HamKayit {
  id: number;
  user_id: string;
  participant_id: string | null;
  accessed_at: string;
  screen: string;
  unmatched_record_id: number | null;
  event_id: number | null;
}

/** participant_access_log.screen değerlerinin ekrandaki adı. */
export const KAYIT_EKRANI_ADLARI: Readonly<Record<string, string>> = {
  katilimci_detayi: "Katılımcı detayı",
  katilimci_listesi: "Katılımcı listesi",
  katilimci_haftalik_degisim: "Katılımcı haftalık değişim",
  degerlendirme_360: "360° değerlendirme",
  eslesmeyen_kayitlar: "Eşleşmeyen kayıtlar",
  etkinlik_detayi: "Etkinlik detayı (ad listeleri)",
  uretim_urunleri: "Ürünler (ekip üyesi adları)",
  uyarilar: "Uyarılar",
  erisim_kayitlari: "Erişim kayıtları",
};

export const ADI_YOK = "Adı bulunamadı";
export const KATILIMCI_YOK = "—";

export interface KayitSatiri {
  id: number;
  /** Kaydı bırakan Direktörlük kullanıcısı. */
  goruntuleyen: string;
  /** Görüntülenen katılımcı; kişi kolonu boş kayıtta açıklayıcı metin. */
  katilimci: string;
  ekran: string;
  /** "14.12.2026 09:30" (Europe/Istanbul). */
  zaman: string;
  /** Zaman damgası, <time dateTime>. */
  zamanIso: string;
}

function katilimciMetni(k: HamKayit, adlar: ReadonlyMap<string, string>) {
  if (k.participant_id !== null) return adlar.get(k.participant_id) ?? ADI_YOK;
  if (k.unmatched_record_id !== null) return "Eşleşmeyen kayıt";
  if (k.screen === "etkinlik_detayi") return "Etkinlik ad listesi";
  // Açılış başına tek satır yazan sayfalar (E7-T04, E5-T09).
  if (k.screen === "uyarilar") return "Uyarılar listesi";
  if (k.screen === "erisim_kayitlari") return "Erişim kayıtları listesi";
  return KATILIMCI_YOK;
}

/** Ham kaydı ekran satırına çevirir. Adlar ortak.users'tan, oturumla okunur. */
export function kayitSatiri(
  k: HamKayit,
  adlar: ReadonlyMap<string, string>,
): KayitSatiri {
  return {
    id: k.id,
    goruntuleyen: adlar.get(k.user_id) ?? ADI_YOK,
    katilimci: katilimciMetni(k, adlar),
    ekran: KAYIT_EKRANI_ADLARI[k.screen] ?? k.screen,
    zaman: formatTarihSaat(k.accessed_at),
    zamanIso: k.accessed_at,
  };
}

/** Listenin altında süzgeci özetleyen metin. */
export function suzgecOzeti(
  s: Pick<ErisimSuzgeci, "baslangic" | "bitis" | "katilimci">,
): string {
  const parcalar: string[] = [];
  if (s.baslangic && s.bitis)
    parcalar.push(`${formatGun(s.baslangic)} – ${formatGun(s.bitis)}`);
  else if (s.baslangic) parcalar.push(`${formatGun(s.baslangic)} ve sonrası`);
  else if (s.bitis) parcalar.push(`${formatGun(s.bitis)} ve öncesi`);
  if (s.katilimci) parcalar.push(`katılımcı: "${s.katilimci}"`);
  return parcalar.length === 0 ? "Süzgeç yok" : parcalar.join(" · ");
}

/** Bugünün Türkiye günü; tarih alanlarının üst sınırı. */
export function bugun(an: Date = new Date()): Gun {
  return istanbulGunu(an);
}
