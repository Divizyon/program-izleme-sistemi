import type { OkunanUyari, UyariOkumaSonucu } from "@/lib/uyari-kayit";
import { formatTarihSaat } from "@/lib/tarih";
import { uyariHedefi } from "@/lib/uyari";

// Uyarılar ekranının saf kuralları (E7-T04, AC-02.1–02.5, 04.2, 05.1, 05.2).
// Kayıt E7-T01'de: okuma ve hesaplama lib/supabase/uyari-deposu.ts
// (uyarilariOku, uyarilariYenile), biçim lib/uyari-kayit.ts. Burada okunan
// verinin ekran biçimi, süzme, sıralama ve ekran metinleri durur.
//
// Ekranda yalnızca kayıttaki alanlar görünür: tür, konu türü, ekip,
// açıklama (metni kuralın epici verir; kişi adı, talep içeriği, Günlük kaydı,
// akran eşiği altındaki puan yazılmaz), değer ve eşik, zamanlar, karar
// durumu. Katılımcı uyarısında kişinin adı görünür (PO Sıla Ergezen,
// 15 Aralık); her açılışta erişim kaydına tek satır yazılır, yazılamazsa ad
// gösterilmez. Etkinliğin kimliği yazılmaz; kaynak ekrana bağlantıyla açılır. Ekip kayıtta kimlikle (squad_ref =
// ortak.squads.id) tutulur; adı ortak.squads'tan okunur.

export const KONU_TURLERI = {
  ekip: "Ekip",
  katilimci: "Katılımcı",
  etkinlik: "Etkinlik",
  // E6-T12 "Ürün hedefinin gerisinde" (divizyon-veri#266).
  program: "Program",
} as const;
export type KonuTuru = keyof typeof KONU_TURLERI;

export const KARAR_DURUMLARI = {
  pending: "Karar alınmadı",
  decided: "Karar alındı",
} as const;
export type KararDurumu = keyof typeof KARAR_DURUMLARI;

export const KAPANMA_NEDENLERI = {
  resolved: "Durum sona erdi",
  participant_inactive: "Katılımcı devre dışı",
  type_disabled: "Uyarı türü kapatıldı",
} as const;
export type KapanmaNedeni = keyof typeof KAPANMA_NEDENLERI;

export interface Uyari {
  id: number;
  tur: string;
  konuTuru: KonuTuru;
  konuId: string;
  /** Konunun ekibinin kimliği (squad_ref); ekip uyarısında ekibin kendisi. */
  ekip: string | null;
  aciklama: string;
  deger: number | null;
  esik: number | null;
  kaynak: string;
  acilma: Date;
  sonGorulme: Date;
  kapanma: Date | null;
  kapanmaNedeni: KapanmaNedeni | null;
  kararDurumu: KararDurumu;
  /** Karar notu (E7-T07): yalnız son hali; yoksa null. */
  kararNotu: { metin: string; yazanId: string | null; zaman: Date } | null;
}

function tarih(iso: string): Date | null {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** E7-T01'in okuduğu uyarıyı ekran biçimine çevirir; zamanı bozuksa null. */
export function okunandanUyari(u: OkunanUyari): Uyari | null {
  const acilma = tarih(u.ilkGorulme);
  const sonGorulme = tarih(u.sonGorulme);
  const kapanma = u.kapanma === null ? null : tarih(u.kapanma);
  const id = Number(u.id);
  if (!acilma || !sonGorulme || (u.kapanma !== null && !kapanma)) return null;
  if (!Number.isFinite(id)) return null;
  const notZamani = u.kararNotu ? tarih(u.kararNotu.zaman) : null;
  return {
    id,
    tur: u.tur,
    konuTuru: u.konu.tur,
    konuId: u.konu.id,
    ekip: u.ekipRef?.trim() || null,
    aciklama: u.aciklama,
    deger: u.deger,
    esik: u.esik,
    kaynak: uyariHedefi(u.tur, u.baglanti),
    acilma,
    sonGorulme,
    kapanma,
    kapanmaNedeni: u.kapanmaNedeni,
    kararDurumu: u.kararDurumu,
    kararNotu:
      u.kararNotu && notZamani
        ? {
            metin: u.kararNotu.metin,
            yazanId: u.kararNotu.yazanId,
            zaman: notZamani,
          }
        : null,
  };
}

export interface UyariTuru {
  anahtar: string;
  ad: string;
  acik: boolean;
}

/** Son hesaplama (izleme.alert_runs'ın en yeni satırı). */
export interface Hesaplama {
  zaman: Date;
  /** Kuralı bu hesaplamada hata veren türler. */
  hataliTurler: readonly string[];
}

/** Ekranın verisi. */
export interface UyariVerisi {
  uyarilar: readonly Uyari[];
  turler: readonly UyariTuru[];
  /** En son hesaplama; hiç hesaplama yapılmadıysa null. */
  sonHesaplama: Hesaplama | null;
  /** Son hesaplamada hata veren türlerin son başarılı hesaplaması. */
  sonBasarili: ReadonlyMap<string, Date | null>;
  /** Ekip kimliği → ad (ortak.squads); okunamazsa boş. */
  ekipAdlari: ReadonlyMap<string, string>;
  /**
   * Katılımcı kimliği → ad (ortak.users). Erişim kaydı yazılamadıysa ya da
   * adlar okunamadıysa boş: ad yerine yalnız ekip görünür (PO, 15 Aralık).
   */
  kisiAdlari: ReadonlyMap<string, string>;
  /**
   * Karar notunu en son yazanın kimliği → ad (ortak.users; E7-T07). Yazan
   * Direktörlük kullanıcısıdır, katılımcı değil; okunamazsa boş (ad yerine
   * yalnız zaman).
   */
  notYazanAdlari: ReadonlyMap<string, string>;
}

/** uyarilariOku'nun "tamam" sonucundan ekranın verisi. */
export function uyariVerisiOlustur(
  sonuc: Extract<UyariOkumaSonucu, { durum: "tamam" }>,
  ekipAdlari: ReadonlyMap<string, string>,
  kisiAdlari: ReadonlyMap<string, string> = new Map(),
  notYazanAdlari: ReadonlyMap<string, string> = new Map(),
): UyariVerisi {
  const uyarilar = [...sonuc.acik, ...sonuc.gecmis]
    .map(okunandanUyari)
    .filter((u): u is Uyari => u !== null);
  const sonZaman = sonuc.sonHesaplama ? tarih(sonuc.sonHesaplama.zaman) : null;
  return {
    uyarilar,
    turler: sonuc.turler.map((t) => ({
      anahtar: t.kod,
      ad: t.ad,
      acik: t.acik,
    })),
    sonHesaplama:
      sonuc.sonHesaplama && sonZaman
        ? { zaman: sonZaman, hataliTurler: sonuc.sonHesaplama.hataliTurler }
        : null,
    sonBasarili: new Map(
      Object.entries(sonuc.sonBasarili).map(([tur, z]) => [
        tur,
        z ? tarih(z) : null,
      ]),
    ),
    ekipAdlari,
    kisiAdlari,
    notYazanAdlari,
  };
}

/** Karar notunu en son yazanların kimlikleri (adları okunacak), tekil. */
export function notYazanKimlikleri(
  sonuc: Extract<UyariOkumaSonucu, { durum: "tamam" }>,
): string[] {
  const kimlikler = new Set<string>();
  for (const u of [...sonuc.acik, ...sonuc.gecmis]) {
    if (u.kararNotu?.yazanId) kimlikler.add(u.kararNotu.yazanId);
  }
  return [...kimlikler];
}

/**
 * Notun altındaki son düzenleme bilgisi (AC-08.3): "Son düzenleme: Ayşe
 * Yılmaz · 16.12.2026 14:05". Yazanın adı okunamazsa yalnız zaman.
 */
export function kararNotuBilgisi(
  not: NonNullable<Uyari["kararNotu"]>,
  notYazanAdlari: ReadonlyMap<string, string>,
): string {
  const ad = not.yazanId ? notYazanAdlari.get(not.yazanId) : undefined;
  const zaman = formatTarihSaat(not.zaman);
  return `Son düzenleme: ${ad ? `${ad} · ${zaman}` : zaman}`;
}

/** Katılımcı uyarılarının konu kimlikleri (adları okunacak kişiler), tekil. */
export function katilimciKimlikleri(
  sonuc: Extract<UyariOkumaSonucu, { durum: "tamam" }>,
): string[] {
  const kimlikler = new Set<string>();
  for (const u of [...sonuc.acik, ...sonuc.gecmis]) {
    if (u.konu.tur === "katilimci") kimlikler.add(u.konu.id);
  }
  return [...kimlikler];
}

/**
 * Uyarının konusunun ekranda yazılan adı: katılımcıda kişinin adı, ekipte
 * ekibin adı. Etkinlikte ya da adı gösterilemeyen katılımcıda null (ekranda
 * yalnız konu türü ve ekip görünür).
 */
export function konuAdi(
  u: Pick<Uyari, "konuTuru" | "konuId">,
  veri: Pick<UyariVerisi, "ekipAdlari" | "kisiAdlari">,
): string | null {
  if (u.konuTuru === "katilimci") return veri.kisiAdlari.get(u.konuId) ?? null;
  if (u.konuTuru === "ekip") return ekipAdi(veri.ekipAdlari, u.konuId);
  return null;
}

// --- Süzme ------------------------------------------------------------------

/** Adresteki süzme alanları. */
export const SUZME_ALANLARI = {
  tur: "tur",
  ekip: "ekip",
  konu: "konu",
  karar: "karar",
} as const;

export interface Suzme {
  tur: string | null;
  ekip: string | null;
  konu: KonuTuru | null;
  karar: KararDurumu | null;
}

type Parametre = string | string[] | undefined;

function tekDeger(p: Parametre): string | null {
  const v = (Array.isArray(p) ? p[0] : p)?.trim();
  return v ? v : null;
}

function anahtarMi<T extends object>(
  nesne: T,
  deger: string | null,
): deger is Extract<keyof T, string> {
  return deger !== null && Object.hasOwn(nesne, deger);
}

/**
 * Adresten süzme. Tür ve ekip serbest metindir (listede olmayan değer boş
 * sonuç verir); konu türü ve karar durumu bilinmiyorsa yok sayılır.
 */
export function suzmeCoz(p: {
  tur?: Parametre;
  ekip?: Parametre;
  konu?: Parametre;
  karar?: Parametre;
}): Suzme {
  const konu = tekDeger(p.konu);
  const karar = tekDeger(p.karar);
  return {
    tur: tekDeger(p.tur),
    ekip: tekDeger(p.ekip),
    konu: anahtarMi(KONU_TURLERI, konu) ? konu : null,
    karar: anahtarMi(KARAR_DURUMLARI, karar) ? karar : null,
  };
}

export function suz(uyarilar: readonly Uyari[], s: Suzme): Uyari[] {
  return uyarilar.filter(
    (u) =>
      (s.tur === null || u.tur === s.tur) &&
      (s.ekip === null || u.ekip === s.ekip) &&
      (s.konu === null || u.konuTuru === s.konu) &&
      (s.karar === null || u.kararDurumu === s.karar),
  );
}

// --- Sıralama ---------------------------------------------------------------

/** Açık uyarılar, en yeniden eskiye (açılma zamanı; eşitse kayıt sırası). */
export function acikUyarilar(uyarilar: readonly Uyari[]): Uyari[] {
  return uyarilar
    .filter((u) => u.kapanma === null)
    .sort((a, b) => b.acilma.getTime() - a.acilma.getTime() || b.id - a.id);
}

/** Geçmiş uyarılar: kapananlar, en son kapanan önce. */
export function gecmisUyarilar(uyarilar: readonly Uyari[]): Uyari[] {
  return uyarilar
    .filter((u): u is Uyari & { kapanma: Date } => u.kapanma !== null)
    .sort((a, b) => b.kapanma.getTime() - a.kapanma.getTime() || b.id - a.id);
}

// --- Seçenekler ve metinler ------------------------------------------------

const tr = new Intl.Collator("tr", { sensitivity: "base" });

/** Ekibin adı; adı okunamayan ekip kimliğiyle yazılır. */
export function ekipAdi(
  ekipAdlari: ReadonlyMap<string, string>,
  ekip: string,
): string {
  return ekipAdlari.get(ekip) ?? `Ekip ${ekip}`;
}

/** Ekip filtresinin seçenekleri: kayıtlardaki ekipler, ada göre alfabetik. */
export function ekipSecenekleri(
  uyarilar: readonly Uyari[],
  ekipAdlari: ReadonlyMap<string, string>,
): { id: string; ad: string }[] {
  const ekipler = new Set<string>();
  for (const u of uyarilar) if (u.ekip) ekipler.add(u.ekip);
  return [...ekipler]
    .map((id) => ({ id, ad: ekipAdi(ekipAdlari, id) }))
    .sort((a, b) => tr.compare(a.ad, b.ad));
}

/** Tür adı; ayarlarda olmayan tür (beklenmez) anahtarıyla yazılır. */
export function turAdi(turler: readonly UyariTuru[], anahtar: string): string {
  return turler.find((t) => t.anahtar === anahtar)?.ad ?? anahtar;
}

const sayiBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 2,
});

/**
 * "12 / 10". Eşiği bilerek boş olan türde (ör. "Ekip dikkat": değer neden
 * sayısı) yalnız değer yazılır. Değer kurallarca hep üretilir (Niyazi,
 * 15 Aralık); yine de yoksa "—".
 */
export function degerEsikMetni(u: Pick<Uyari, "deger" | "esik">): string {
  const deger = u.deger === null ? "—" : sayiBicimi.format(u.deger);
  return u.esik === null ? deger : `${deger} / ${sayiBicimi.format(u.esik)}`;
}

/**
 * Kaynak ekrana bağlantı. Kayıt göreli yol tutar (`/` ile başlar); başka
 * siteye giden (`//`) ya da ters bölü veya boşluk içeren yol bağlantı olmaz
 * (tarayıcı sekme ve satır sonunu silince `/\t/x` → `//x` olur).
 */
export function kaynakBaglantisi(yol: string): string | null {
  if (!yol.startsWith("/") || yol.startsWith("//") || /[\s\\]/.test(yol)) {
    return null;
  }
  return yol;
}

/** Hesabı son hesaplamada hata veren açık tür (PO, 14 Aralık). */
export interface HesaplanamayanTur {
  anahtar: string;
  ad: string;
  /** Türün son başarılı hesaplaması; hiç olmadıysa null. */
  sonBasarili: Date | null;
}

/**
 * Son hesaplamada kuralı hata veren türler. Bu türlerin açık uyarılarına
 * dokunulmadığı için ekran türün hesaplanamadığını ve son başarılı
 * hesaplamanın zamanını söyler.
 */
export function hesaplanamayanTurler(
  turler: readonly UyariTuru[],
  son: Hesaplama | null,
  sonBasarili: ReadonlyMap<string, Date | null>,
): HesaplanamayanTur[] {
  if (son === null) return [];
  return son.hataliTurler.map((anahtar) => ({
    anahtar,
    ad: turAdi(turler, anahtar),
    sonBasarili: sonBasarili.get(anahtar) ?? null,
  }));
}

/** "hesaplanamadı · son başarılı hesaplama: 14.12.2026 18:05" */
export function hesaplanamadiMetni(t: HesaplanamayanTur): string {
  return `hesaplanamadı · son başarılı hesaplama: ${
    t.sonBasarili ? formatTarihSaat(t.sonBasarili) : "yok"
  }`;
}
