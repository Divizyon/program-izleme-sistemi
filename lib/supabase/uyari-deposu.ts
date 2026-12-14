import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { oturumuOku } from "@/lib/oturum";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { UYARI_KURALLARI } from "@/lib/supabase/uyari-kurallari";
import {
  uyarilariOkuVe,
  uyarilariYenileVeKaydet,
  type UyariKayitBagimliliklari,
  type UyariOkumaBagimliliklari,
  type UyariOkumaSonucu,
  type UyariSatiri,
  type UyariYenilemeSonucu,
} from "@/lib/uyari-kayit";

// Uyarı kaydının veritabanı işleri · E7-T01. Ekranlar (E7-T04 Uyarılar,
// E7-T05 detaylar) tabloları kendisi okumaz; buradaki iki fonksiyonu çağırır.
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

/** Geçmiş uyarıların en çok kaç satırı okunur. */
const GECMIS_SINIRI = 500;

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

async function izinVar(): Promise<boolean> {
  const oturum = await oturumuOku();
  if (!oturum?.rol) return false;
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("ortak")
    .rpc("has_permission", {
      p_app: "izleme",
      p_resource: "alerts",
      p_action: "read",
    });
  if (error) throw new Error(`İzin okunamadı: ${error.message}`);
  return data === true;
}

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
  izinVar,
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
      await izleme().from("alerts").update(alanlar).eq("id", id),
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
  izinVar,
  acikUyarilar,

  async gecmisUyarilar() {
    const sonuc = await izleme()
      .from("alerts")
      .select(ALERT_SUTUNLARI)
      .not("closed_at", "is", null)
      .order("closed_at", { ascending: false })
      .limit(GECMIS_SINIRI);
    hataVarsa("Geçmiş uyarılar okunamadı", sonuc);
    return (sonuc.data ?? []) as UyariSatiri[];
  },

  async sonHesaplama() {
    const sonuc = await izleme()
      .from("alert_runs")
      .select("ran_at")
      .order("ran_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    hataVarsa("Son hesaplama okunamadı", sonuc);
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

/** Açık ve geçmiş uyarılar, son hesaplama zamanı. Hata fırlatmaz. */
export function uyarilariOku(): Promise<UyariOkumaSonucu> {
  return uyarilariOkuVe(okumaBagimliliklari);
}
