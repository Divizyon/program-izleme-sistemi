import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { GUNLUK_SEMASI } from "@/lib/gunluk-katilim";
import {
  TALEP_DURUM_GORUNUMU,
  TALEP_DURUM_SUTUNLARI,
  TALEP_GORUNUMU,
  TALEP_IZIN_KAYNAGI,
  TALEP_YANIT_SUTUNLARI,
  talepYanitlariniOku,
  type TalepYanitBagimliliklari,
  type TalepYanitOkumaSonucu,
} from "@/lib/gunluk-talep-yanit";
import { oturumuOku } from "@/lib/oturum";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { gunlukKatilimBagimliliklari } from "@/lib/supabase/gunluk-katilim-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Dijital Günlük talep yanıtı ve durumu okumasının veritabanı işleri
// (T-18.7, K4). Doğrulama, süzme ve süre hesabı lib/gunluk-talep-yanit.ts'te.
//
// - İzin kullanıcının oturumuyla: getUser() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünümlere hiç gidilmez.
// - Talep ve durum geçmişi görünümleri (dv#214) service_role ile; yalnızca
//   gereken sütunlar seçilir (üstlenen, kapanış, sahip ve değiştiren yok).
// - Dönemler (ortak.iterations) kullanıcının oturumuyla (RLS) okunur.
// - Her okuma izleme.import_log'a bir satır yazar (T-12.2); katılım
//   okumasıyla aynı yol (source gunluk, mode screen).

/** Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** gunluk şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function gunluk(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(GUNLUK_SEMASI);
}

/** Hata kodunu "görünüm yok"a çevirir; başka hatayı fırlatır. */
function gorunumSonucu(
  gorunum: string,
  sonuc:
    | { satirlar: unknown[]; hata: null }
    | { satirlar: null; hata: { code: string; message: string } },
): unknown[] | null {
  if (sonuc.hata) {
    if (GORUNUM_YOK_KODLARI.has(sonuc.hata.code)) return null;
    throw new Error(`${gorunum} okunamadı: ${sonuc.hata.message}`);
  }
  return sonuc.satirlar;
}

export const talepYanitBagimliliklari: TalepYanitBagimliliklari = {
  logYaz: gunlukKatilimBagimliliklari.logYaz,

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

  async talepleriOku() {
    // PostgREST 1000 satırda keser; sayfa sayfa okunur. Sıra kesin
    // (açılış, talep kimliği) olsun ki sayfalar arasında satır atlanmasın.
    const sonuc = await sayfaliOku((bas, son) =>
      gunluk()
        .from(TALEP_GORUNUMU)
        .select(TALEP_YANIT_SUTUNLARI)
        .order("created_at", { ascending: true })
        .order("request_id", { ascending: true })
        .range(bas, son),
    );
    return gorunumSonucu(TALEP_GORUNUMU, sonuc);
  },

  async durumlariOku() {
    // Doğru sıra event_id artan sırasıdır (sözleşme, bölüm 4).
    const sonuc = await sayfaliOku((bas, son) =>
      gunluk()
        .from(TALEP_DURUM_GORUNUMU)
        .select(TALEP_DURUM_SUTUNLARI)
        .order("event_id", { ascending: true })
        .range(bas, son),
    );
    return gorunumSonucu(TALEP_DURUM_GORUNUMU, sonuc);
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
export function talepYanitlariniGetir(): Promise<TalepYanitOkumaSonucu> {
  return talepYanitlariniOku(talepYanitBagimliliklari);
}
