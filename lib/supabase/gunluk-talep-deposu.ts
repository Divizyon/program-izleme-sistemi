import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { GUNLUK_SEMASI } from "@/lib/gunluk-katilim";
import { TALEP_GORUNUMU, TALEP_IZIN_KAYNAGI } from "@/lib/gunluk-talep";
import {
  gunlukTalepVerisiniOku,
  TALEP_OKUMA_SUTUNLARI,
  type TalepVerisiBagimliliklari,
  type TalepVerisiSonucu,
} from "@/lib/gunluk-talep-okuma";
import {
  TALEP_DURUM_GORUNUMU,
  TALEP_DURUM_SUTUNLARI,
} from "@/lib/gunluk-talep-yanit";
import { oturumuOku } from "@/lib/oturum";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { gunlukKatilimBagimliliklari } from "@/lib/supabase/gunluk-katilim-deposu";
import { ekranOkumasi } from "@/lib/supabase/ekran-okumasi-deposu";
import { izlemeIzniVar } from "@/lib/supabase/kabuk";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Dijital Günlük talep okumasının veritabanı işleri (T-18.6 + T-18.7, K4).
//
// Talepleri okuyan her ekran buradaki gunlukTalepVerisiniGetir()'i kullanır;
// görünümleri kendisi okumaz. İki kartın okuması tek okumadır: talep ve durum
// görünümleri birer kez okunur, import_log'a tek satır yazılır. Doğrulama,
// süzme ve birleştirme lib/gunluk-talep-okuma.ts'te.
//
// - İzin kullanıcının oturumuyla: getClaims() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünümlere hiç gidilmez.
// - Talep ve durum geçmişi görünümleri (dv#214) service_role ile; yalnızca
//   gereken sütunlar seçilir (talep sahibi, içerik, üstlenen, kapanış ve
//   durumu değiştirenin kimliği seçilmez).
// - Dönemler (ortak.iterations) kullanıcının oturumuyla (RLS) okunur.
// - Her okuma izleme.import_log'a bir satır yazar; katılım okumasıyla aynı
//   yol (source gunluk, mode screen; gunluk-katilim-deposu).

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

export const gunlukTalepBagimliliklari: TalepVerisiBagimliliklari = {
  logYaz: gunlukKatilimBagimliliklari.logYaz,

  async izinVar() {
    const oturum = await oturumuOku();
    if (!oturum?.rol) return false;
    return izlemeIzniVar(TALEP_IZIN_KAYNAGI);
  },

  async talepleriOku() {
    const ekran = await ekranOkumasi("talep_ekrani");
    if (ekran) return ekran[TALEP_GORUNUMU];
    // PostgREST 1000 satırda keser; sayfa sayfa okunur. Sıra kesin
    // (açılış, talep kimliği) olsun ki sayfalar arasında satır atlanmasın.
    const sonuc = await sayfaliOku((bas, son) =>
      gunluk()
        .from(TALEP_GORUNUMU)
        .select(TALEP_OKUMA_SUTUNLARI)
        .order("created_at", { ascending: true })
        .order("request_id", { ascending: true })
        .range(bas, son),
    );
    return gorunumSonucu(TALEP_GORUNUMU, sonuc);
  },

  async durumlariOku() {
    const ekran = await ekranOkumasi("talep_ekrani");
    if (ekran) return ekran[TALEP_DURUM_GORUNUMU];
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
export function gunlukTalepVerisiniGetir(): Promise<TalepVerisiSonucu> {
  return gunlukTalepVerisiniOku(gunlukTalepBagimliliklari);
}
