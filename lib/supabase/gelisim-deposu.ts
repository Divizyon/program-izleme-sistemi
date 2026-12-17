import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Json } from "@/lib/database.types";
import {
  GELISIM_GORUNUMU,
  GELISIM_KAYNAGI,
  GELISIM_KOLONLARI,
  GELISIM_SEMASI,
  gelisimDonemleriniOku,
  YAYIMLANMIS,
  type GelisimDonemleriSonucu,
  type GelisimOkumaBagimliliklari,
} from "@/lib/gelisim-sutunu";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Gelişim sütununun veritabanı işleri (E6-T03). Saf kurallar
// lib/gelisim-sutunu.ts'te.
//
// - İzin 360 sonuç okumasıyla aynı: getClaims() oturumuyla
//   ortak.has_permission('izleme', 'degerlendirme_sonuc', 'read'). İzin yoksa
//   görünüme hiç gidilmez. Veri ekip düzeyindedir; kişi kolonu yoktur.
// - Görünüm service_role ile okunur (yalnızca service_role'e açık, AGENTS.md).
// - Her okuma izleme.import_log'a service_role ile bir satır yazar
//   (source degerlendirme, mode screen; T-13.1).

/** 360 sonuç okumasının izin kaynağı (lib/supabase/degerlendirme-360-deposu.ts ile aynı). */
const IZIN_KAYNAGI = "degerlendirme_sonuc";

/** Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** deg360 şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function deg360(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(
    GELISIM_SEMASI,
  );
}

export const gelisimBagimliliklari: GelisimOkumaBagimliliklari = {
  async izinVar() {
    const supabase = await sunucuIstemcisi();
    const { data: dogrulama } = await supabase.auth.getClaims();
    if (!dogrulama?.claims.sub) return false;
    const { data, error } = await supabase
      .schema("ortak")
      .rpc("has_permission", {
        p_app: "izleme",
        p_resource: IZIN_KAYNAGI,
        p_action: "read",
      });
    if (error) throw new Error(`İzin okunamadı: ${error.message}`);
    return data === true;
  },

  async oku(sprintIdler) {
    // Sıra kesin olsun ki sayfalar arasında satır atlanmasın.
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      deg360()
        .from(GELISIM_GORUNUMU)
        .select(GELISIM_KOLONLARI.join(", "))
        .in("sprint_id", [...sprintIdler])
        .eq("result_status", YAYIMLANMIS)
        .order("period_id", { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(`${GELISIM_GORUNUMU} okunamadı: ${hata.message}`);
    }
    return satirlar;
  },

  async logYaz(log) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("import_log")
      .insert({
        source: GELISIM_KAYNAGI,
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
 * Ekran açılışı ve "Yenile" için tek giriş noktası: verilen sprintlerin
 * yayımlanmış satırları tek okumada. Program İlerlemesi seçili sprinti ve
 * ondan önce başlamış sprintleri ister (E6-T03 ortalaması, E6-T05 önceki
 * sprint ve son yayımlanmış dönem).
 */
export function gelisimDonemleriniGetir(
  sprintIdler: readonly number[],
): Promise<GelisimDonemleriSonucu> {
  return gelisimDonemleriniOku(gelisimBagimliliklari, sprintIdler);
}
