import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";

import { oturumuOku } from "@/lib/oturum";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { izlemeIzniVar, kabuguOku } from "@/lib/supabase/kabuk";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { UYARI_KURALLARI } from "@/lib/supabase/uyari-kurallari";
import {
  uyarilariOkuVe,
  uyarilariYenileVeKaydet,
  type OkunanUyariSatiri,
  type UyariFiltresi,
  type UyariKayitBagimliliklari,
  type UyariOkumaBagimliliklari,
  type UyariOkumaSonucu,
  type UyariSatiri,
  type UyariYenilemeSonucu,
} from "@/lib/uyari-kayit";
import type { TurAyariSatiri, TurGuncellemesi } from "@/lib/uyari-ayarlari";
import {
  KONU_TURU_DB,
  type KonuTuru,
  type UyariKonusu,
  type UyariTuru,
} from "@/lib/uyari";

// Uyarı kaydının veritabanı işleri · E7-T01. Ekranlar (E7-T04 Uyarılar,
// E7-T05 detaylar, panel menüsündeki sayı) tabloları kendisi okumaz;
// buradaki fonksiyonları çağırır: uyarilariYenile, uyarilariOku,
// uyariIzniVar, acikUyariSayisiniOku.
//
// - İzin kullanıcının oturumuyla: ortak.has_permission('izleme', 'alerts',
//   'read'). İzin yoksa tablolara hiç gidilmez.
// - Tablolar (divizyon-veri#259: izleme.alerts, alert_types, alert_runs)
//   istemciye kapalı; service_role ile okunur ve yazılır (K4).
// - Tablolar database.types.ts'te henüz yok (dev'e uygulanınca yeniden
//   üretilecek); satır tipleri lib/uyari-kayit.ts'te.
// - Devre dışı katılımcılar ortak.users'tan, kullanıcının oturumuyla.

const ALERT_SUTUNLARI =
  "id, alert_type, subject_type, subject_id, squad_ref, description, value, threshold, source_path, opened_at, last_seen_at, closed_at, close_reason";

/** Tablo henüz yoksa PostgREST'in döndüğü kodlar. */
const TABLO_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** Aynı tür + konu için ikinci açık satır (alerts_one_open). */
const TEKIL_IHLAL = "23505";

function izleme(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema("izleme");
}

function hataVarsa(
  islem: string,
  sonuc: { error: { message: string } | null },
): void {
  if (sonuc.error) throw new Error(`${islem}: ${sonuc.error.message}`);
}

/**
 * Uyarıları okuma izni: has_permission('izleme', 'alerts', 'read'),
 * kullanıcının oturumuyla. İzin okunamazsa hata fırlatır. Uyarılar sayfası
 * (E7-T04) ve panel menüsü de bunu kullanır. cache(): aynı istekte menü,
 * yenileme ve okuma tek has_permission çağrısı yapar.
 */
export const uyariIzniVar = cache(async (): Promise<boolean> => {
  const oturum = await oturumuOku();
  if (!oturum?.rol) return false;
  return izlemeIzniVar("alerts");
});

async function acikUyarilar(): Promise<UyariSatiri[]> {
  const sonuc = await izleme()
    .from("alerts")
    .select(ALERT_SUTUNLARI)
    .is("closed_at", null)
    .order("opened_at", { ascending: false });
  hataVarsa("Açık uyarılar okunamadı", sonuc);
  return (sonuc.data ?? []) as UyariSatiri[];
}

const kayitBagimliliklari: UyariKayitBagimliliklari = {
  izinVar: uyariIzniVar,
  acikUyarilar,

  async turAyarlari() {
    const sonuc = await izleme().from("alert_types").select("key, is_enabled");
    hataVarsa("Uyarı türleri okunamadı", sonuc);
    return ((sonuc.data ?? []) as { key: string; is_enabled: boolean }[]).map(
      (t) => ({ kod: t.key, acik: t.is_enabled }),
    );
  },

  async devreDisiKatilimcilar() {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("users")
      .select("id")
      .eq("is_active", false);
    if (error) throw new Error(`Kişiler okunamadı: ${error.message}`);
    return data.map((u) => u.id);
  },

  async calismaYaz(c) {
    hataVarsa(
      "Hesaplama kaydı yazılamadı",
      await izleme()
        .from("alert_runs")
        .insert({
          ran_at: c.ranAt,
          ran_by: c.ranBy,
          checked_types: [...c.kontrolEdilen],
          failed_types: [...c.hataVeren],
        }),
    );
  },

  async ekle(satir) {
    const sonuc = await izleme().from("alerts").insert(satir);
    if (sonuc.error?.code === TEKIL_IHLAL) return "zaten_acik";
    hataVarsa("Uyarı eklenemedi", sonuc);
    return "eklendi";
  },

  async acigiGuncelle(anahtar, alanlar) {
    hataVarsa(
      "Uyarı güncellenemedi",
      await izleme()
        .from("alerts")
        .update(alanlar)
        .eq("alert_type", anahtar.alert_type)
        .eq("subject_type", anahtar.subject_type)
        .eq("subject_id", anahtar.subject_id)
        .is("closed_at", null),
    );
  },

  async guncelle(id, alanlar) {
    hataVarsa(
      "Uyarı güncellenemedi",
      // Arada kapanmış (ör. tür kapatıldı, type_disabled) satıra dokunma.
      await izleme()
        .from("alerts")
        .update(alanlar)
        .eq("id", id)
        .is("closed_at", null),
    );
  },

  async kapat(id, kapanma, neden) {
    hataVarsa(
      "Uyarı kapatılamadı",
      await izleme()
        .from("alerts")
        .update({ closed_at: kapanma, close_reason: neden })
        .eq("id", id)
        .is("closed_at", null),
    );
  },
};

const okumaBagimliliklari: UyariOkumaBagimliliklari = {
  izinVar: uyariIzniVar,

  async uyarilar(filtre: UyariFiltresi) {
    const sonuc = await sayfaliOku((bas, son) => {
      let sorgu = izleme()
        .from("alerts")
        .select(
          `${ALERT_SUTUNLARI}, decision_status, decision_note, decision_note_by, decision_note_at`,
        );
      if (filtre.konu) {
        sorgu = sorgu
          .eq("subject_type", KONU_TURU_DB[filtre.konu.tur])
          .eq("subject_id", filtre.konu.id);
      }
      if (filtre.yalnizAcik) sorgu = sorgu.is("closed_at", null);
      if (filtre.ekipRef) sorgu = sorgu.eq("squad_ref", filtre.ekipRef);
      return sorgu.order("id", { ascending: true }).range(bas, son);
    });
    if (sonuc.hata) {
      throw new Error(`Uyarılar okunamadı: ${sonuc.hata.message}`);
    }
    return sonuc.satirlar as unknown as OkunanUyariSatiri[];
  },

  async turler() {
    const sonuc = await izleme()
      .from("alert_types")
      .select("key, name, is_enabled")
      .order("name", { ascending: true });
    hataVarsa("Uyarı türleri okunamadı", sonuc);
    return (sonuc.data ?? []) as {
      key: string;
      name: string;
      is_enabled: boolean;
    }[];
  },

  async sonCalisma() {
    const sonuc = await izleme()
      .from("alert_runs")
      .select("ran_at, failed_types")
      .order("ran_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    hataVarsa("Son hesaplama okunamadı", sonuc);
    return sonuc.data as { ran_at: string; failed_types: string[] } | null;
  },

  async sonBasarili(tur: string) {
    // Türün kuralının çağrıldığı ve hata vermediği en yeni çalışma
    // (uyari-bicimi.md · Hesaplama, 5. adım).
    const sonuc = await izleme()
      .from("alert_runs")
      .select("ran_at")
      .contains("checked_types", [tur])
      .not("failed_types", "cs", `{${tur}}`)
      .order("ran_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    hataVarsa("Son başarılı hesaplama okunamadı", sonuc);
    return (sonuc.data as { ran_at: string } | null)?.ran_at ?? null;
  },
};

/**
 * Uyarılar sayfası açılışı ve "Yenile" (E7-T04): açık türlerin kurallarını
 * çağırır, sonucu kaydeder. Hata fırlatmaz; sonuç döner.
 */
export function uyarilariYenile(girdi: {
  kullaniciId: string;
}): Promise<UyariYenilemeSonucu> {
  return uyarilariYenileVeKaydet(
    { kullaniciId: girdi.kullaniciId, kurallar: UYARI_KURALLARI },
    kayitBagimliliklari,
  );
}

/** Zilin hesaplama aralığı: bütün kullanıcılar için ortak. */
const ZIL_HESAP_ARALIGI_MS = 5 * 60_000;

/** Son hesaplama 5 dakikadan eski mi (ya da hiç yok mu)? İzin yoksa false. */
export async function uyariHesabiEskiMi(): Promise<boolean> {
  if (!(await uyariIzniVar())) return false;
  const son = await okumaBagimliliklari.sonCalisma();
  return !son || Date.now() - Date.parse(son.ran_at) > ZIL_HESAP_ARALIGI_MS;
}

/**
 * Uyarılar (açık ve geçmiş), tür listesi, son hesaplama ve hata veren
 * türlerin son başarılı hesaplaması. E7-T05 için konu ya da ekip süzmesi
 * verilebilir. Hata fırlatmaz.
 */
export function uyarilariOku(
  filtre: UyariFiltresi = {},
): Promise<UyariOkumaSonucu> {
  return uyarilariOkuVe(okumaBagimliliklari, filtre);
}

/**
 * Açık uyarılar, son hesaplamadan (zil, Etkinlikler). Kabuk okumasıyla gelir;
 * fonksiyon henüz yoksa uyarilariOku'dan. Kabukta kişi kimliği yoktur:
 * katılımcı uyarısının konu kimliği boş gelir. Hata fırlatmaz.
 */
export async function acikUyarilariOku(): Promise<UyariOkumaSonucu> {
  const kabuk = await kabuguOku().catch(() => null);
  if (!kabuk) return uyarilariOku({ yalnizAcik: true });
  const satirlar = kabuk.acik_uyarilar;
  return uyarilariOkuVe(
    {
      ...okumaBagimliliklari,
      izinVar: async () => satirlar !== null,
      uyarilar: async () =>
        (satirlar ?? []).map((s) => ({
          ...s,
          subject_id: s.subject_id ?? "",
          closed_at: null,
          close_reason: null,
        })),
    },
    { yalnizAcik: true },
  );
}

/**
 * Açık uyarının konusu (zildeki ekip / katılımcı kartı). İzin yoksa
 * "yetkisiz", açık uyarı yoksa null; hata fırlatır.
 */
export async function uyariKonusunuOku(
  uyariId: number,
): Promise<UyariKonusu | "yetkisiz" | null> {
  if (!(await uyariIzniVar())) return "yetkisiz";
  const sonuc = await izleme()
    .from("alerts")
    .select("subject_type, subject_id")
    .eq("id", uyariId)
    .is("closed_at", null)
    .maybeSingle();
  hataVarsa("Uyarının konusu okunamadı", sonuc);
  const satir = sonuc.data as {
    subject_type: string;
    subject_id: string;
  } | null;
  const tur = (Object.keys(KONU_TURU_DB) as KonuTuru[]).find(
    (t) => KONU_TURU_DB[t] === satir?.subject_type,
  );
  return satir && tur ? { tur, id: satir.subject_id } : null;
}

/**
 * Karar notu yazma izni (E7-T07): has_permission('izleme', 'alerts',
 * 'update'), kullanıcının oturumuyla. İzin okunamazsa hata fırlatır.
 */
export async function uyariGuncellemeIzniVar(): Promise<boolean> {
  const oturum = await oturumuOku();
  if (!oturum?.rol) return false;
  return izlemeIzniVar("alerts", "update");
}

/**
 * Karar notunu yazar (E7-T07): yalnız son hali tutulur; yazan ve zaman
 * birlikte güncellenir. Açık ya da kapanmış uyarıya yazılır (tetikleyici
 * kapanan uyarıda yalnız karar notuna izin verir). İzni çağıran kontrol eder
 * (uyariGuncellemeIzniVar). Uyarı yoksa false; hata fırlatır.
 */
export async function kararNotuYaz(girdi: {
  uyariId: number;
  not: string;
  yazan: string;
  zaman: string;
}): Promise<boolean> {
  const sonuc = await izleme()
    .from("alerts")
    .update({
      decision_note: girdi.not,
      decision_note_by: girdi.yazan,
      decision_note_at: girdi.zaman,
    })
    .eq("id", girdi.uyariId)
    .select("id");
  hataVarsa("Karar notu yazılamadı", sonuc);
  return ((sonuc as { data: unknown[] | null }).data ?? []).length > 0;
}

/**
 * Ana menüdeki sayı: açık uyarı sayısı, yani son hesaplamanın bıraktığı
 * durum. Menü hesaplamayı tetiklemez. İzin yoksa, tablo henüz yoksa ya da
 * okunamazsa null; menü sayı göstermez. (Esmanur, E7-T04 #233'ten taşındı.)
 */
export async function acikUyariSayisiniOku(): Promise<number | null> {
  try {
    if (!(await uyariIzniVar())) return null;
    const { count, error } = await izleme()
      .from("alerts")
      .select("id", { count: "exact", head: true })
      .is("closed_at", null);
    if (error) {
      if (!TABLO_YOK_KODLARI.has(error.code)) {
        console.error("Açık uyarı sayısı okunamadı:", error.code);
      }
      return null;
    }
    return count ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Uyarı türü ayarları · E7-T06. Aç / kapat ve Epic 7 eşiği alert_types'ta;
// istemciye kapalı, service_role ile (K4). Önce izin, kullanıcının oturumuyla:
// ortak.has_permission('izleme', 'alert_types', 'read' | 'update').
// Değişiklik geçmişini (alert_type_changes) ve kapatılan türün açık
// uyarılarını kapatmayı veritabanı tetikleyicisi yapar.

const TUR_AYARI_SUTUNLARI =
  "key, name, is_enabled, threshold_unit, threshold_value, threshold_default";

async function turIzniVar(eylem: "read" | "update"): Promise<boolean> {
  const oturum = await oturumuOku();
  if (!oturum?.rol) return false;
  return izlemeIzniVar("alert_types", eylem);
}

/** Ayarları görme izni (izleme · alert_types · read). Hata fırlatabilir. */
export const uyariAyarOkumaIzniVar = cache(() => turIzniVar("read"));

/** Ayarları değiştirme izni (izleme · alert_types · update). Hata fırlatabilir. */
export const uyariAyarGuncellemeIzniVar = cache(() => turIzniVar("update"));

/**
 * Bütün türlerin ayarı. İzin yoksa null; okunamazsa hata fırlatır.
 */
export async function uyariTurAyarlariniOku(): Promise<
  TurAyariSatiri[] | null
> {
  if (!(await uyariAyarOkumaIzniVar())) return null;
  const sonuc = await izleme().from("alert_types").select(TUR_AYARI_SUTUNLARI);
  hataVarsa("Uyarı türü ayarları okunamadı", sonuc);
  return (sonuc.data ?? []) as TurAyariSatiri[];
}

/**
 * Tek türün ayarı; satırı yoksa null. İzin kontrolünden sonra çağrılır
 * (uyariAyariniKaydet önce güncelleme iznini arar).
 */
export async function uyariTurAyariniOku(
  tur: UyariTuru,
): Promise<TurAyariSatiri | null> {
  const sonuc = await izleme()
    .from("alert_types")
    .select(TUR_AYARI_SUTUNLARI)
    .eq("key", tur)
    .maybeSingle();
  hataVarsa("Uyarı türü ayarı okunamadı", sonuc);
  return (sonuc.data as TurAyariSatiri | null) ?? null;
}

/**
 * Türün aç / kapat durumunu ya da eşiğini günceller. updated_by her zaman
 * dolu (boşsa tetikleyici reddeder). İzin kontrolünden sonra çağrılır.
 */
export async function uyariTurunuGuncelle(
  tur: UyariTuru,
  alanlar: TurGuncellemesi,
): Promise<void> {
  hataVarsa(
    "Uyarı türü güncellenemedi",
    await izleme().from("alert_types").update(alanlar).eq("key", tur),
  );
}
