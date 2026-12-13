import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  AKTIFLIK_GORUNUMU,
  AKTIFLIK_IZIN_KAYNAGI,
  gunlukAktifliginiOku,
  programGunleriniSec,
  type AktiflikOkumaBagimliliklari,
  type AktiflikOkumaSonucu,
} from "@/lib/gunluk-aktiflik";
import { GUNLUK_KAYNAGI, GUNLUK_SEMASI } from "@/lib/gunluk-katilim";
import { oturumuOku } from "@/lib/oturum";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { gunlukKatilimBagimliliklari } from "@/lib/supabase/gunluk-katilim-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { kisiselVeriyiGorebilir } from "@/lib/yetki";

// Dijital Günlük aktiflik görünümünün veritabanı işleri (T-2.2, K4).
//
// Aktifliği okuyan her ekran buradaki gunlukAktifliginiGetir()'i kullanır;
// görünümü kendisi okumaz. Doğrulama ve hesap lib/gunluk-aktiflik.ts'te.
//
// - Rol ve izin kullanıcının oturumuyla: getClaims() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünüme hiç gidilmez.
// - Görünüm, eşleşmeyen kayıt ve aktarım log'u service_role ile.
// - Program takvimi (ortak.iterations, ortak.events) kullanıcının oturumuyla
//   (RLS) okunur; günler bugünkü programın kapsamıyla süzülür (programKapsami).
// - Sonradan ortak listede bulunan kişinin açık eşleşmeyen kaydı
//   mark_unmatched_matched ile kapatılır (T-17.1).
// - Eşleşmeyen kayıt, ortak katılımcı ve log işleri katılım okumasıyla aynıdır
//   (aynı kaynak: gunluk, mode: screen); gunluk-katilim-deposu'ndan alınır.
// - Kişi düzeyi veri (kisiler) rol matrisine göre sunucuda süzülür.

/** Eşleşmeyen kaydın alanı; record_unmatched ile aynı (unmatched_records.field). */
const ESLESMEYEN_ALANI = "participant";

/** Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** gunluk şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function gunluk(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(GUNLUK_SEMASI);
}

export const gunlukAktiflikBagimliliklari: AktiflikOkumaBagimliliklari = {
  ortakKatilimcilar: gunlukKatilimBagimliliklari.ortakKatilimcilar,
  eslesmeyenleriYaz: gunlukKatilimBagimliliklari.eslesmeyenleriYaz,
  logYaz: gunlukKatilimBagimliliklari.logYaz,

  async acikEslesmeyenler() {
    const { data, error } = await servisIstemcisi()
      .schema("izleme")
      .from("unmatched_records")
      .select("source_record_id")
      .eq("source", GUNLUK_KAYNAGI)
      .eq("field", ESLESMEYEN_ALANI)
      .eq("status", "unmatched");
    if (error)
      throw new Error(`Eşleşmeyen kayıtlar okunamadı: ${error.message}`);
    return data.map((k) => k.source_record_id);
  },

  async eslesenleriIsaretle(kimlikler) {
    const izleme = servisIstemcisi().schema("izleme");
    for (const kimlik of kimlikler) {
      const { error } = await izleme.rpc("mark_unmatched_matched", {
        p_source: GUNLUK_KAYNAGI,
        p_source_record_id: kimlik,
        p_field: ESLESMEYEN_ALANI,
      });
      if (error)
        throw new Error(`Eşleşen kayıt işaretlenemedi: ${error.message}`);
    }
  },

  async izinVar() {
    const oturum = await oturumuOku();
    if (!oturum?.rol) return false;
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .rpc("has_permission", {
        p_app: "izleme",
        p_resource: AKTIFLIK_IZIN_KAYNAGI,
        p_action: "read",
      });
    if (error) throw new Error(`İzin okunamadı: ${error.message}`);
    return data === true;
  },

  async kisiGorebilir() {
    const oturum = await oturumuOku();
    return kisiselVeriyiGorebilir(oturum?.rol ?? null);
  },

  async oku() {
    // PostgREST 1000 satırda keser; sayfa sayfa okunur. Sıra kesin
    // (gün, kişi, oluşturulma) olsun ki sayfalar arasında satır atlanmasın.
    // Yalnızca dört alan seçilir; kayıt içeriği görünümde zaten yoktur.
    // Silinen girdi görünümden çıkmaz, deleted_at dolu gelir (T-2.4).
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      gunluk()
        .from(AKTIFLIK_GORUNUMU)
        .select("user_id, entry_day, created_at, deleted_at")
        .order("entry_day", { ascending: true })
        .order("user_id", { ascending: true })
        .order("created_at", { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(`${AKTIFLIK_GORUNUMU} okunamadı: ${hata.message}`);
    }
    return satirlar;
  },

  async programGunleri(bugun) {
    // Program takvimi: bugünkü programın (bitişik iterasyon zinciri)
    // etkinliklerinin Türkiye günleri; katılım ekranlarıyla aynı kural (T-1.1).
    const ortak = (await sunucuIstemcisi()).schema("ortak");
    const [iterasyonlar, etkinlikler] = await Promise.all([
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
      sayfaliOku((bas, son) =>
        ortak
          .from("events")
          .select("id, iteration_id, starts_at")
          .order("id", { ascending: true })
          .range(bas, son),
      ),
    ]);
    if (iterasyonlar.error) {
      throw new Error(
        `Program dönemleri okunamadı: ${iterasyonlar.error.message}`,
      );
    }
    if (etkinlikler.hata) {
      throw new Error(`Program takvimi okunamadı: ${etkinlikler.hata.message}`);
    }
    return programGunleriniSec(iterasyonlar.data, etkinlikler.satirlar, bugun);
  },
};

/** Ekran açılışı ve "Yenile" için tek giriş noktası. */
export function gunlukAktifliginiGetir(): Promise<AktiflikOkumaSonucu> {
  return gunlukAktifliginiOku(gunlukAktiflikBagimliliklari);
}
