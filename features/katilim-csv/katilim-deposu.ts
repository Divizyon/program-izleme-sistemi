import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { KatilimDeposu } from "./kaydetme";

/** Bir istekte sorulan kimlik sayısı; 36 karakterlik UUID'lerle URL kısa kalır. */
const PARCA = 100;

/**
 * Katılım kayıtlarını izleme.attendance'a kullanıcının oturumuyla yazar;
 * yetkiyi RLS verir (attendance create/update izni ve entered_by = auth.uid()).
 *
 * Aynı katılımcı + gün varsa güncellenir (upsert, participant_id +
 * program_day). Kayıtlar tek istekte gönderilir; PostgREST bunu tek
 * işlemde çalıştırır, hata olursa hiçbiri yazılmaz.
 *
 * is_active = true gönderilir: pasif bir kayıt yeniden yüklenince aktifleşir
 * (TL kararı, 6 Aralık).
 *
 * Katılımcı kontrolü ortak.users'tan okunur; RLS oturum açan herkese okuma
 * verir. Kimlikler URL'ye sığsın diye parça parça sorulur.
 */
export const katilimDeposu: KatilimDeposu = {
  async kaydet(kayitlar) {
    const supabase = await sunucuIstemcisi();
    const { error } = await supabase
      .schema("izleme")
      .from("attendance")
      .upsert([...kayitlar], { onConflict: "participant_id,program_day" });
    if (error) {
      throw new Error(`Katılım kayıtları yazılamadı: ${error.message}`);
    }
  },

  async bulunanKatilimcilar(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const bulunan = new Set<string>();
    for (let i = 0; i < kimlikler.length; i += PARCA) {
      const { data, error } = await supabase
        .schema("ortak")
        .from("users")
        .select("id")
        .in("id", kimlikler.slice(i, i + PARCA));
      if (error) {
        throw new Error(`Katılımcılar okunamadı: ${error.message}`);
      }
      for (const { id } of data) bulunan.add(id);
    }
    return bulunan;
  },
};
