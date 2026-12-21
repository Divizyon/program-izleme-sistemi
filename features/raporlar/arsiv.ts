import { z } from "zod";

import {
  dosyaAdiParcasi,
  RAPOR_TURU_ADLARI,
  type DosyaBicimi,
  type RaporTablosu,
  type RaporTuru,
} from "@/lib/rapor-dosyasi";
import { ayAdi } from "@/lib/rapor-kurallari";
import { formatTarihSaat } from "@/lib/tarih";

// Rapor arşivi ekranı (E9-T07 · US-9.3.2, US-9.3.3). Saf kurallar.
//
// Kayıtlar izleme.report_archive'dan (E9-T06, divizyon-veri 20261217160000)
// Direktör'ün kendi oturumuyla okunur; okuma izni yalnız direktor'de
// (has_permission izleme.report_archive read) ve aynı izin bucket'taki
// dosyaları açar. Arşivdeki rapor değişmez: tablo yalnız ekleme alır, ekran
// güncel veriyle yeniden oluşturmaz, saklanan dosyayı gösterir ve indirir.

/** E9-T06'nın bucket'ı (features/raporlar/depo.ts · ARSIV_BUCKET ile aynı). */
export const ARSIV_BUCKET = "izleme-report-archive";

export const ARSIV_METINLERI = {
  bos: "Henüz rapor alınmadı",
  eslesmeYok: "Bu filtreyle eşleşen rapor yok.",
  saklama:
    "Raporlar alındığı tarihten itibaren 1 yıl saklanır; bu süre boyunca silinmez ve açılabilir.",
  yenidenOlusturulamaz:
    "Arşivdeki rapor güncel veriyle yeniden oluşturulamaz. Güncel hali için yukarıdan yeni rapor alın.",
  okunamadi: "Arşiv okunamadı. Sayfayı yenileyip tekrar deneyin.",
  acilamadi: "Rapor açılamadı. Lütfen yeniden deneyin.",
  dosyaYok: "Rapor dosyası bulunamadı.",
} as const;

/** Açılan raporun üstündeki not (US-9.3.3 · AC-2). */
export function halidirMetni(alinmaAni: string | Date): string {
  return `Bu rapor ${formatTarihSaat(alinmaAni)} tarihindeki halidir`;
}

/** Adresteki arşiv parametreleri; ay (?ay=) ve sprint (?sprint=) korunur. */
export const ARSIV_PARAMETRELERI = {
  tur: "arsiv_tur",
  donem: "arsiv_donem",
  kayit: "arsiv",
} as const;

export interface ArsivSatiri {
  id: string;
  tur: RaporTuru;
  /** Aylık raporda "2026-11"; sprint özetinde null. */
  ay: string | null;
  /** Sprint özetinde ortak.sprints kimliği; aylıkta null. */
  sprintId: number | null;
  /** Raporu alan Direktör (ortak.users). */
  alanKisi: string;
  /** Alınma anı (ISO). */
  alinmaAni: string;
  xlsxYolu: string;
  pdfYolu: string;
}

const satirSemasi = z
  .object({
    id: z.string().uuid(),
    report_type: z.enum(["monthly", "sprint"]),
    month: z
      .string()
      .regex(/^\d{4}-\d{2}-01$/)
      .nullable(),
    sprint_id: z.number().int().nullable(),
    taken_by: z.string(),
    taken_at: z.string(),
    xlsx_path: z.string().min(1),
    pdf_path: z.string().min(1),
  })
  .refine((s) =>
    s.report_type === "monthly" ? s.month !== null : s.sprint_id !== null,
  );

/** Tablonun satırı; biçimi tutmayan satır null (ekrana girmez). */
export function arsivSatiri(veri: unknown): ArsivSatiri | null {
  const s = satirSemasi.safeParse(veri);
  if (!s.success) return null;
  const d = s.data;
  return {
    id: d.id,
    tur: d.report_type === "monthly" ? "aylik" : "sprint",
    ay: d.month === null ? null : d.month.slice(0, 7),
    sprintId: d.sprint_id,
    alanKisi: d.taken_by,
    alinmaAni: d.taken_at,
    xlsxYolu: d.xlsx_path,
    pdfYolu: d.pdf_path,
  };
}

/** Dönem anahtarı (filtre değeri): "ay:2026-11" ya da "sprint:3". */
export function donemAnahtari(s: Pick<ArsivSatiri, "ay" | "sprintId">): string {
  return s.ay !== null ? `ay:${s.ay}` : `sprint:${s.sprintId}`;
}

export interface ArsivFiltresi {
  tur: RaporTuru | null;
  donem: string | null;
}

type Parametre = string | string[] | undefined;
const tek = (p: Parametre) => (Array.isArray(p) ? p[0] : p) ?? "";

export function arsivFiltresiOku(p: {
  tur: Parametre;
  donem: Parametre;
}): ArsivFiltresi {
  const tur = tek(p.tur);
  const donem = tek(p.donem);
  return {
    tur: tur === "aylik" || tur === "sprint" ? tur : null,
    donem: /^(ay:\d{4}-\d{2}|sprint:\d+)$/.test(donem) ? donem : null,
  };
}

export interface ArsivAdlari {
  sprintAdlari: ReadonlyMap<number, string>;
  kisiAdlari: ReadonlyMap<string, string>;
}

/** Ad okunamadığında (ör. silinmiş sprint ya da kişi). */
export const AD_YOK = "—";

export function donemAdi(
  s: Pick<ArsivSatiri, "ay" | "sprintId">,
  adlar: Pick<ArsivAdlari, "sprintAdlari">,
): string {
  if (s.ay !== null) return ayAdi(s.ay);
  return (s.sprintId !== null && adlar.sprintAdlari.get(s.sprintId)) || AD_YOK;
}

export interface ArsivListeSatiri {
  id: string;
  turAdi: string;
  donemAdi: string;
  /** "17.12.2026 14:30" (Europe/Istanbul) */
  alinma: string;
  alanAdi: string;
}

export interface ArsivListesi {
  satirlar: ArsivListeSatiri[];
  /** Dönem filtresinin seçenekleri: arşivde geçen dönemler, yeniden eskiye. */
  donemSecenekleri: { deger: string; etiket: string }[];
  /** Liste boşsa gösterilecek metin; değilse null. */
  bosMetin: string | null;
}

/**
 * Liste: en son alınan üstte (US-9.3.2 · AC-1), türe ve döneme göre süzülür
 * (AC-2). Arşiv boşsa "Henüz rapor alınmadı" (AC-3).
 */
export function arsivListesi(
  satirlar: readonly ArsivSatiri[],
  filtre: ArsivFiltresi,
  adlar: ArsivAdlari,
): ArsivListesi {
  const sirali = [...satirlar].sort(
    (a, b) => Date.parse(b.alinmaAni) - Date.parse(a.alinmaAni),
  );
  const turdekiler = sirali.filter(
    (s) => filtre.tur === null || s.tur === filtre.tur,
  );
  const gorunen = turdekiler.filter(
    (s) => filtre.donem === null || donemAnahtari(s) === filtre.donem,
  );

  const secenekler = new Map<string, string>();
  for (const s of turdekiler) {
    const anahtar = donemAnahtari(s);
    if (!secenekler.has(anahtar)) {
      secenekler.set(
        anahtar,
        `${donemAdi(s, adlar)} · ${RAPOR_TURU_ADLARI[s.tur]}`,
      );
    }
  }

  return {
    satirlar: gorunen.map((s) => ({
      id: s.id,
      turAdi: RAPOR_TURU_ADLARI[s.tur],
      donemAdi: donemAdi(s, adlar),
      alinma: formatTarihSaat(s.alinmaAni),
      alanAdi: adlar.kisiAdlari.get(s.alanKisi) ?? AD_YOK,
    })),
    donemSecenekleri: [...secenekler].map(([deger, etiket]) => ({
      deger,
      etiket,
    })),
    bosMetin:
      satirlar.length === 0
        ? ARSIV_METINLERI.bos
        : gorunen.length === 0
          ? ARSIV_METINLERI.eslesmeYok
          : null,
  };
}

/** Saklanan Excel'in içeriği (lib/rapor-excel.ts'in yazdığı düzen). */
export interface ArsivIcerigi {
  baslik: string;
  ustBilgi: Array<[string, string]>;
  notlar: string[];
  tablolar: RaporTablosu[];
}

/**
 * Saklanan Excel'in satırlarından raporun o günkü hali. Excel tek sayfadır
 * (E9-T05): başlık, boş satır, üst bilgi (etiket–değer), boş satır ve notlar,
 * her tablo için boş satır, tablo başlığı, sütunlar ve satırlar. Değerler
 * dosyadaki metindir; yeniden hesaplanmaz.
 */
export function arsivIcerigi(satirlar: readonly string[][]): ArsivIcerigi {
  const temiz = satirlar.map((s) => {
    const h = [...s];
    while (h.length > 0 && h[h.length - 1].trim() === "") h.pop();
    return h;
  });
  const baslik = temiz[0]?.[0] ?? "";

  // Boş satırlarla ayrılan bloklar (başlıktan sonra).
  const bloklar: string[][][] = [];
  let blok: string[][] = [];
  for (const s of temiz.slice(1)) {
    if (s.length === 0) {
      if (blok.length > 0) bloklar.push(blok);
      blok = [];
    } else {
      blok.push(s);
    }
  }
  if (blok.length > 0) bloklar.push(blok);

  const icerik: ArsivIcerigi = {
    baslik,
    ustBilgi: [],
    notlar: [],
    tablolar: [],
  };
  for (const b of bloklar) {
    const ilk = b[0];
    if (b.length >= 2 && ilk.length === 1 && b[1].length >= 2) {
      // Tablo: başlık, sütunlar, satırlar.
      const sutunlar = b[1];
      icerik.tablolar.push({
        baslik: ilk[0],
        sutunlar,
        satirlar: b.slice(2).map((s) => sutunlar.map((_, i) => s[i] ?? "")),
      });
    } else if (b.every((s) => s.length === 2) && icerik.ustBilgi.length === 0) {
      icerik.ustBilgi = b.map((s) => [s[0], s[1]] as [string, string]);
    } else {
      icerik.notlar.push(...b.map((s) => s.join(" ")));
    }
  }
  return icerik;
}

/**
 * Yeniden indirilen dosyanın adı: rapor türü, dönem ve alınma anı.
 * "aylik-gosterge-raporu-2026-11-alinma-2026-12-17-1430.pdf". Yalnız a-z,
 * 0-9, "-" ve "." taşır (Content-Disposition'da güvenli).
 */
export function arsivDosyaAdi(
  s: ArsivSatiri,
  donemMetni: string,
  bicim: DosyaBicimi,
): string {
  const donem = s.ay ?? (dosyaAdiParcasi(donemMetni) || `sprint-${s.sprintId}`);
  const zaman = formatTarihSaat(s.alinmaAni).replace(
    /^(\d{2})\.(\d{2})\.(\d{4}) (\d{2}):(\d{2})$/,
    "$3-$2-$1-$4$5",
  );
  return `${dosyaAdiParcasi(RAPOR_TURU_ADLARI[s.tur])}-${donem}-alinma-${dosyaAdiParcasi(zaman)}.${bicim}`;
}

/** Ekranın adresi; ay, sprint ve arşiv filtresi korunur. */
export function arsivAdresi(p: {
  ay: string | null;
  sprint: string | null;
  filtre: ArsivFiltresi;
  kayit?: string | null;
}): string {
  const s = new URLSearchParams();
  if (p.ay) s.set("ay", p.ay);
  if (p.sprint) s.set("sprint", p.sprint);
  if (p.filtre.tur) s.set(ARSIV_PARAMETRELERI.tur, p.filtre.tur);
  if (p.filtre.donem) s.set(ARSIV_PARAMETRELERI.donem, p.filtre.donem);
  if (p.kayit) s.set(ARSIV_PARAMETRELERI.kayit, p.kayit);
  const sorgu = s.toString();
  return `/raporlar${sorgu ? `?${sorgu}` : ""}#rapor-bolum-arsiv`;
}

/** Yeniden indirme adresi (app/raporlar/arsiv/[id]/route.ts). */
export function arsivIndirmeAdresi(id: string, bicim: DosyaBicimi): string {
  return `/raporlar/arsiv/${encodeURIComponent(id)}?bicim=${bicim}`;
}
