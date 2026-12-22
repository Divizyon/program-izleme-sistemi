import { z } from "zod";

import { istanbulGunu, type Gun } from "@/lib/devam";
import {
  dogrula,
  kimlik,
  zorunluMetin,
  type DogrulamaHatasi,
} from "@/lib/dogrulama";
import { KATILIM_IZIN_KAYNAGI } from "@/lib/gunluk-katilim";
import type { ProgramKapsami } from "@/lib/program-secimi";

// Dijital Günlük'ten talep okuma (T-18.6, AC-18.1, 18.2, 18.7–18.9). Talepler
// Program İzleme'ye kopyalanmaz (K4, AC-00.6): ekran açılınca ve "Yenile"de
// Günlük'ün talep görünümü okunur (dv#214, gunluk.pizle_gunluk_talep_v1).
// Sözleşme: divizyon-veri docs/izleme/pizle_gunluk_talep_v1-sozlesme.md.
//
// Okunan alanlar (talep başına bir satır): talep kimliği, tür, açılma zamanı
// ve dönem kimliği. İlk yanıt zamanı, durum geçmişi ve yanıt süresi T-18.7'de
// (lib/gunluk-talep-yanit.ts). Talep içeriği, mesajlar ve talep sahibi
// okunmaz. Durum yalnızca geri alınan talebi ayırmak için okunur, taşınmaz.
//
// Kurallar (PO, Sıla Ergezen, 12 Aralık):
// - Tür iki gruptur: Öneri ve Destek (PO, 12 Aralık 23:54). İkisi de toplama
//   girer; ekranda ayrı ayrı seçilebilir, varsayılan görünümde ikisi birlikte.
// - "Diğer" grubu yoktur: other türündeki ve listede olmayan türdeki talep
//   hiçbir sayıya girmez (PO, 13 Aralık 00:14). Hata değildir, listeye girmez.
// - Geri alınan (cancelled) talep toplamdan düşer, hiçbir sayıya girmez.
//   Silinen talep görünüme hiç gelmez.
// - Açılma zamanı Türkiye saatiyle kullanılır; gece 23:30'da açılan talep
//   Türkiye gününe düşer.
// - Dönem, açılma gününü ortak.iterations ile eşleştirerek Program İzleme'de
//   bulunur; Günlük'ten alan istenmez. Programın başı da aynı yerden gelir
//   (ilk dönemin starts_on'u; programKapsami, T-1.1).
//
// Bu dosya saf mantıktır. Görünüm tek okumada okunur (lib/gunluk-talep-okuma.ts,
// lib/supabase/gunluk-talep-deposu.ts; server-only, service_role; K4); yanıt
// ve durum bilgisi aynı satırlardan lib/gunluk-talep-yanit.ts'te çıkar.

/** Talep görünümü (dv#214). Şema katılım okumasıyla aynıdır (gunluk). */
export const TALEP_GORUNUMU = "pizle_gunluk_talep_v1";

/**
 * Okuma izninin kaynağı. Katalogda talep için ayrı bir kaynak yok; katılım
 * izni kullanılır (PR açıklamasında açık soru).
 */
export const TALEP_IZIN_KAYNAGI = KATILIM_IZIN_KAYNAGI;

/** Geri alınan talebin durumu; bu talep hiçbir sayıya girmez. */
export const GERI_ALINAN_DURUM = "cancelled";

/**
 * Tür grubu (ekranda ayrı ayrı seçilebilir). "oneri"nin ekrandaki adı "Geri
 * bildirim"; eski proje önerileri de onda sayılır (Sıla Ergezen, 22 Aralık).
 */
export type TurGrubu = "oneri" | "destek";

export const TUR_GRUBU_ADLARI: Readonly<Record<TurGrubu, string>> = {
  oneri: "Geri bildirim",
  destek: "Destek",
};

/** Tür kodlarının grubu (PO, 12 Aralık). other bilerek yok. */
export const TUR_GRUPLARI: Readonly<Record<string, TurGrubu>> = {
  project_proposal: "oneri",
  tech_support: "destek",
  program_mentoring: "destek",
  venue_operations: "destek",
  // Günlük'ün yeni türleri (dv#320); eskiler pasif, eski talepler duruyor.
  support: "destek",
  feedback: "oneri",
};

/**
 * Türün grubu. other ve listede olmayan kod (Günlük'te admin yeni tür
 * ekleyebilir) hiçbir gruba girmez: null; bu talep sayılmaz.
 */
export function turGrubu(turKodu: string): TurGrubu | null {
  return TUR_GRUPLARI[turKodu] ?? null;
}

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);

const zamanDamgasi = zorunluMetin().refine(
  (v) => !Number.isNaN(Date.parse(v)),
  "E02",
);

/** pizle_gunluk_talep_v1'in bir satırı (yalnız seçilen sütunlar). */
export const talepSatiriSemasi = z.object({
  request_id: zorunlu(kimlik()),
  /** Tür kodu olduğu gibi (tech_support, project_proposal, …). */
  type_code: zorunlu(zorunluMetin()),
  /** Talebin açıldığı zaman. */
  created_at: zorunlu(zamanDamgasi),
  /** Yalnızca geri alınanı ayırmak için; taşınmaz. */
  status: zorunlu(zorunluMetin()),
});

/** Ekrana giden talep: PO'nun istediği alanlar, kişi bilgisi yok. */
export interface GunlukTalep {
  talepId: string;
  /** Tür kodu (Günlük'teki gibi). */
  tur: string;
  /** Türün grubu: Öneri ya da Destek. */
  turGrubu: TurGrubu;
  /** Açılma zamanı (ISO metin, görünümden geldiği gibi). */
  acilisZamani: string;
  /** Açılma günü, Türkiye saatiyle ("YYYY-AA-GG"). */
  acilisGunu: Gun;
  /** Açılma gününün dönemi (ortak.iterations.id). */
  donemId: number;
}

/** Hata raporunda bir satır: görünümün kaçıncı kaydı, hangi alan. */
export interface TalepOkumaHatasi extends DogrulamaHatasi {
  gorunum: typeof TALEP_GORUNUMU;
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/**
 * Açılma gününün programdaki dönemi (ortak.iterations.id). Gün programın
 * dışındaysa ya da program yoksa null.
 */
export function talepDonemi(
  acilisGunu: Gun,
  kapsam: ProgramKapsami | null,
): number | null {
  if (kapsam === null) return null;
  const donem = kapsam.donemler.find(
    (d) => d.baslangic <= acilisGunu && acilisGunu <= d.bitis,
  );
  return donem?.id ?? null;
}

/**
 * Talep satırlarını doğrular, geri alınanları ve program dışındakileri
 * ayırır, türün grubunu ve açılma gününün dönemini bulur.
 *
 * - Zorunlu alanı eksik ya da biçimi hatalı satır T-1.2'nin kodlarıyla
 *   rapora girer, listeye girmez.
 * - Geri alınan, grubu olmayan (other ya da bilinmeyen tür) ve program
 *   dışındaki talep hata değildir; yalnızca listeye girmez.
 * - Satırda başka alan varsa taşınmaz.
 *
 * Talepler açılma zamanına göre eskiden yeniye sıralanır.
 */
export function talepleriDerle(
  talepHam: readonly unknown[],
  kapsam: ProgramKapsami | null,
): {
  talepler: GunlukTalep[];
  hatalar: TalepOkumaHatasi[];
  /** Doğrulamadan geçen satır sayısı. */
  gecerliSatir: number;
} {
  const hatalar: TalepOkumaHatasi[] = [];
  const talepler: GunlukTalep[] = [];
  let gecerliSatir = 0;

  talepHam.forEach((girdi, i) => {
    const sonuc = dogrula(talepSatiriSemasi, girdi);
    if (!sonuc.basarili) {
      for (const h of sonuc.hatalar) {
        hatalar.push({ ...h, gorunum: TALEP_GORUNUMU, sira: i + 1 });
      }
      return;
    }
    gecerliSatir++;
    const s = sonuc.veri;
    if (s.status === GERI_ALINAN_DURUM) return;
    const grup = turGrubu(s.type_code);
    if (grup === null) return;
    const acilisGunu = istanbulGunu(new Date(s.created_at));
    const donemId = talepDonemi(acilisGunu, kapsam);
    if (donemId === null) return;
    talepler.push({
      talepId: s.request_id,
      tur: s.type_code,
      turGrubu: grup,
      acilisZamani: s.created_at,
      acilisGunu,
      donemId,
    });
  });

  return {
    talepler: talepler.sort(
      (a, b) => Date.parse(a.acilisZamani) - Date.parse(b.acilisZamani),
    ),
    hatalar,
    gecerliSatir,
  };
}

/** Seçili tür gruplarındaki talepler; seçim boşsa hepsi (varsayılan). */
export function tureGoreSuz(
  talepler: readonly GunlukTalep[],
  gruplar: ReadonlySet<TurGrubu>,
): GunlukTalep[] {
  if (gruplar.size === 0) return [...talepler];
  return talepler.filter((t) => gruplar.has(t.turGrubu));
}
