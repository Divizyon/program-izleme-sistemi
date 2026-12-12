import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { GUNLUK_SEMASI } from "@/lib/gunluk-katilim";
import {
  gunlukTalepleriniOku,
  TALEP_GORUNUMU,
  TALEP_IZIN_KAYNAGI,
  TALEP_SUTUNLARI,
  type TalepOkumaBagimliliklari,
  type TalepOkumaSonucu,
} from "@/lib/gunluk-talep";
import { oturumuOku } from "@/lib/oturum";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Dijital Günlük talep okumasının veritabanı işleri (T-18.6, K4).
//
// Talepleri okuyan her ekran buradaki gunlukTalepleriniGetir()'i kullanır;
// görünümü kendisi okumaz. Doğrulama ve süzme lib/gunluk-talep.ts'te.
//
// - İzin kullanıcının oturumuyla: getUser() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünüme hiç gidilmez.
// - Görünüm service_role ile; yalnızca üç talep sütunu seçilir.
// - Dönemler (ortak.iterations) kullanıcının oturumuyla (RLS) okunur.

/**
 * Görünüm, şema ya da talep sütunları henüz yoksa PostgREST'in döndüğü
 * kodlar. 42703: sütun yok (Günlük ekibi alanları eklemeden önce).
 */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01", "42703"]);

/** gunluk şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function gunluk(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(GUNLUK_SEMASI);
}

const SECILEN_SUTUNLAR = [
  TALEP_SUTUNLARI.kimlik,
  TALEP_SUTUNLARI.acilma,
  TALEP_SUTUNLARI.donem,
].join(", ");

export const gunlukTalepBagimliliklari: TalepOkumaBagimliliklari = {
  async izinVar() {
    const oturum = await oturumuOku();
    if (!oturum?.rol) return false;
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .rpc("has_permission", {
        p_app: "izleme",
        p_resource: TALEP_IZIN_KAYNAGI,
        p_action: "read",
      });
    if (error) throw new Error(`İzin okunamadı: ${error.message}`);
    return data === true;
  },

  async oku() {
    // PostgREST 1000 satırda keser; sayfa sayfa okunur. Sıra kesin
    // (açılma zamanı, talep kimliği) olsun ki sayfalar arasında satır
    // atlanmasın. Yalnızca üç sütun seçilir; talep kimliği olmayan satırlar
    // (talep değil, günlük kaydı) alınmaz.
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      gunluk()
        .from(TALEP_GORUNUMU)
        .select(SECILEN_SUTUNLAR)
        .not(TALEP_SUTUNLARI.kimlik, "is", null)
        .order(TALEP_SUTUNLARI.acilma, { ascending: true })
        .order(TALEP_SUTUNLARI.kimlik, { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(`${TALEP_GORUNUMU} okunamadı: ${hata.message}`);
    }
    return satirlar;
  },

  async iterasyonlar() {
    const ortak = (await sunucuIstemcisi()).schema("ortak");
    const { data, error } = await ortak
      .from("iterations")
      .select("id, name, starts_on, ends_on");
    if (error) {
      throw new Error(`Program dönemleri okunamadı: ${error.message}`);
    }
    return data;
  },
};

/** Ekran açılışı ve "Yenile" için tek giriş noktası. */
export function gunlukTalepleriniGetir(): Promise<TalepOkumaSonucu> {
  return gunlukTalepleriniOku(gunlukTalepBagimliliklari);
}