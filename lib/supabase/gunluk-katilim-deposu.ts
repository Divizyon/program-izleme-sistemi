import "server-only";

import { cache } from "react";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Json } from "@/lib/database.types";
import {
  GUNLUK_KAYNAGI,
  GUNLUK_SEMASI,
  KATILIM_GORUNUMU,
  KATILIM_IZIN_KAYNAGI,
  katilimiOku,
  type KatilimOkumaBagimliliklari,
  type KatilimOkumaSonucu,
} from "@/lib/gunluk-katilim";
import { oturumuOku } from "@/lib/oturum";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Dijital Günlük katılım görünümünün veritabanı işleri (T-1.1, K4).
//
// Katılım okuyan her ekran (katılımcı listesi, Direktörlük toplu görünümü,
// ekip özeti …) buradaki gunlukKatiliminiOku()'yu kullanır; görünümü kendisi
// okumaz. Okuma mantığı ve doğrulama lib/gunluk-katilim.ts'te.
//
// - Rol ve izin kullanıcının oturumuyla: getClaims() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünüme hiç gidilmez.
// - Görünüm, eşleşmeyen kayıt ve aktarım log'u service_role ile.
// - Kişi düzeyi veri döner: ekrana gönderen taraf rol matrisine göre süzer ve
//   gerekiyorsa erişim kaydını yazar (lib/erisim-kaydi.ts).

/** Bir istekte sorulan kimlik sayısı; URL kısa kalsın. */
const PARCA = 100;

/**
 * Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. Görünüm
 * divizyon-veri#135 ile gelecek; o zamana kadar ekran "veri yok" der.
 */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** gunluk şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function gunluk(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(GUNLUK_SEMASI);
}

export const gunlukKatilimBagimliliklari: KatilimOkumaBagimliliklari = {
  async izinVar() {
    const oturum = await oturumuOku();
    if (!oturum?.rol) return false;
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .rpc("has_permission", {
        p_app: "izleme",
        p_resource: KATILIM_IZIN_KAYNAGI,
        p_action: "read",
      });
    if (error) throw new Error(`İzin okunamadı: ${error.message}`);
    return data === true;
  },

  async oku() {
    // Görünüm etkinlik × katılımcı; PostgREST 1000 satırda keser. Sayfa sayfa
    // okunur, sıra kesin (etkinlik zamanı, etkinlik, kişi) olsun ki sayfalar
    // arasında satır atlanmasın.
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      gunluk()
        .from(KATILIM_GORUNUMU)
        .select(
          "event_id, event_title, event_kind, event_date, event_starts_at, event_ends_at, user_id, squad_id, status, source, checked_in_at",
        )
        .order("event_starts_at", { ascending: true })
        .order("event_id", { ascending: true })
        .order("user_id", { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(`${KATILIM_GORUNUMU} okunamadı: ${hata.message}`);
    }
    return satirlar;
  },

  async ortakKatilimcilar(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const bulunan = new Set<string>();
    // Parçalar birbirini beklemez (Performans 4).
    const parcalar: (typeof kimlikler)[number][][] = [];
    for (let i = 0; i < kimlikler.length; i += PARCA)
      parcalar.push(kimlikler.slice(i, i + PARCA));
    const sonuclar = await Promise.all(
      parcalar.map((parca) =>
        supabase.schema("ortak").from("users").select("id").in("id", parca),
      ),
    );
    for (const { data, error } of sonuclar) {
      if (error) throw new Error(`Kişiler okunamadı: ${error.message}`);
      for (const u of data) bulunan.add(u.id);
    }
    return bulunan;
  },

  async eslesmeyenleriYaz(kayitlar) {
    const izleme = servisIstemcisi().schema("izleme");
    // Kayıt başına RPC; birbirini beklemez (Performans 4).
    const sonuclar = await Promise.all(
      kayitlar.map((k) =>
        izleme.rpc("record_unmatched", {
          p_source: k.kaynak,
          p_source_record_id: k.kaynakKayitKimligi,
          p_field: k.alan,
          p_reason: k.neden,
        }),
      ),
    );
    const hata = sonuclar.find((s) => s.error)?.error;
    if (hata) throw new Error(`Eşleşmeyen kayıt yazılamadı: ${hata.message}`);
  },

  async logYaz(log) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("import_log")
      .insert({
        source: GUNLUK_KAYNAGI,
        // Ekran açılışı ve Yenile (divizyon-veri 20261211000200).
        mode: "screen",
        started_at: log.baslangic.toISOString(),
        finished_at: log.bitis.toISOString(),
        result: log.sonuc,
        processed: log.islenen,
        rejected: log.reddedilen,
        errors: log.hatalar as unknown as NonNullable<Json>,
      });
    if (error) throw new Error(`Aktarım log'u yazılamadı: ${error.message}`);
  },
};

/**
 * Ekran açılışı ve "Yenile" için tek giriş noktası.
 * cache(): ana sayfada birden çok kart aynı istekte çağırır; okuma ve
 * import_log satırı istek başına bir kez olur (React cache istek kapsamlıdır).
 */
export const gunlukKatiliminiOku = cache((): Promise<KatilimOkumaSonucu> =>
  katilimiOku(gunlukKatilimBagimliliklari),
);
