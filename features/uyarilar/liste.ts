import { z } from "zod";

import { formatTarihSaat } from "@/lib/tarih";

// Uyarılar ekranının saf kuralları (E7-T04, AC-02.1–02.5, 04.2, 05.1, 05.2).
// Kayıt biçimi divizyon-veri docs/izleme/uyari-bicimi.md'de (E7-T01,
// divizyon-veri#259): izleme.alerts, alert_types, alert_runs. Veritabanı işi
// depo.ts'te; burada okunan satırların biçimi, süzme, sıralama ve ekran
// metinleri durur.
//
// Ekranda yalnızca kayıttaki alanlar görünür: tür, konu türü, ekip,
// açıklama (metni kuralın epici verir; kişi adı, talep içeriği, Günlük kaydı,
// akran eşiği altındaki puan yazılmaz), değer ve eşik, zamanlar, karar
// durumu. Konunun kimliği (katılımcı, etkinlik) ekranda yazılmaz; kaynak
// ekrana bağlantıyla açılır.

export const KONU_TURLERI = {
  team: "Ekip",
  participant: "Katılımcı",
  event: "Etkinlik",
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

const zaman = z
  .string()
  .transform((s) => new Date(s))
  .refine((d) => !Number.isNaN(d.getTime()));

// numeric kolonlar PostgREST'ten sayı ya da metin olarak gelebilir.
const sayi = z
  .union([z.number(), z.string()])
  .nullable()
  .transform((v) => (v === null ? null : Number(v)))
  .refine((v) => v === null || Number.isFinite(v));

/** izleme.alerts'tan okunan kolonlar. */
export const UYARI_KOLONLARI = [
  "id",
  "alert_type",
  "subject_type",
  "subject_id",
  "squad_ref",
  "description",
  "value",
  "threshold",
  "source_path",
  "opened_at",
  "last_seen_at",
  "closed_at",
  "close_reason",
  "decision_status",
] as const;

const uyariSatiri = z.object({
  id: z.number(),
  alert_type: z.string(),
  subject_type: z.enum(["team", "participant", "event"]),
  subject_id: z.string(),
  squad_ref: z.string().nullable(),
  description: z.string(),
  value: sayi,
  threshold: sayi,
  source_path: z.string(),
  opened_at: zaman,
  last_seen_at: zaman,
  closed_at: zaman.nullable(),
  close_reason: z
    .enum(["resolved", "participant_inactive", "type_disabled"])
    .nullable(),
  decision_status: z.enum(["pending", "decided"]),
});

export interface Uyari {
  id: number;
  tur: string;
  konuTuru: KonuTuru;
  konuId: string;
  /** Konunun ekibi (squad_ref); ekip uyarısında ekibin kendisi. */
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
}

/** Satırı doğrular; biçimi tutmayan satır null (ekranda gösterilmez). */
export function uyariOlustur(ham: unknown): Uyari | null {
  const s = uyariSatiri.safeParse(ham);
  if (!s.success) return null;
  const d = s.data;
  return {
    id: d.id,
    tur: d.alert_type,
    konuTuru: d.subject_type,
    konuId: d.subject_id,
    ekip: d.squad_ref?.trim() || null,
    aciklama: d.description,
    deger: d.value,
    esik: d.threshold,
    kaynak: d.source_path,
    acilma: d.opened_at,
    sonGorulme: d.last_seen_at,
    kapanma: d.closed_at,
    kapanmaNedeni: d.close_reason,
    kararDurumu: d.decision_status,
  };
}

export const TUR_KOLONLARI = ["key", "name", "is_enabled"] as const;

const turSatiri = z.object({
  key: z.string(),
  name: z.string(),
  is_enabled: z.boolean(),
});

export interface UyariTuru {
  anahtar: string;
  ad: string;
  acik: boolean;
}

export function turOlustur(ham: unknown): UyariTuru | null {
  const s = turSatiri.safeParse(ham);
  if (!s.success) return null;
  return { anahtar: s.data.key, ad: s.data.name, acik: s.data.is_enabled };
}

export const CALISMA_KOLONLARI = ["ran_at", "failed_types"] as const;

const calismaSatiri = z.object({
  ran_at: zaman,
  failed_types: z.array(z.string()),
});

/** Son hesaplama (izleme.alert_runs'ın en yeni satırı). */
export interface Hesaplama {
  zaman: Date;
  /** Kuralı bu hesaplamada hata veren türler. */
  hataliTurler: readonly string[];
}

export function hesaplamaOlustur(ham: unknown): Hesaplama | null {
  const s = calismaSatiri.safeParse(ham);
  if (!s.success) return null;
  return { zaman: s.data.ran_at, hataliTurler: s.data.failed_types };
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

/** Ekip filtresinin seçenekleri: kayıtlardaki ekipler, alfabetik. */
export function ekipSecenekleri(uyarilar: readonly Uyari[]): string[] {
  const ekipler = new Set<string>();
  for (const u of uyarilar) if (u.ekip) ekipler.add(u.ekip);
  return [...ekipler].sort(tr.compare);
}

/** Tür adı; ayarlarda olmayan tür (beklenmez) anahtarıyla yazılır. */
export function turAdi(turler: readonly UyariTuru[], anahtar: string): string {
  return turler.find((t) => t.anahtar === anahtar)?.ad ?? anahtar;
}

const sayiBicimi = new Intl.NumberFormat("tr-TR", {
  maximumFractionDigits: 2,
});

/** "12 / 10"; değer ya da eşik yoksa "—". */
export function degerEsikMetni(u: Pick<Uyari, "deger" | "esik">): string {
  const yaz = (n: number | null) => (n === null ? "—" : sayiBicimi.format(n));
  return `${yaz(u.deger)} / ${yaz(u.esik)}`;
}

/**
 * Kaynak ekrana bağlantı. Kayıt göreli yol tutar (`/` ile başlar); başka
 * siteye giden (`//`, `/\`) ya da biçimi bozuk yol bağlantı olmaz.
 */
export function kaynakBaglantisi(yol: string): string | null {
  if (!yol.startsWith("/") || yol.startsWith("//") || yol.startsWith("/\\")) {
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
