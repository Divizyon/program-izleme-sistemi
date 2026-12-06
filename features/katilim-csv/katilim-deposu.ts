import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { KatilimDeposu } from "./kaydetme";

/**
 * Katılım kayıtlarını izleme.attendance'a kullanıcının oturumuyla yazar;
 * yetkiyi RLS verir (attendance create/update izni ve entered_by = auth.uid()).
 *
 * Aynı katılımcı + gün varsa güncellenir (upsert, participant_id +
 * program_day). Kayıtlar tek istekte gönderilir; PostgREST bunu tek
 * işlemde çalıştırır, hata olursa hiçbiri yazılmaz.
 *
 * is_active gönderilmez: yeni satır varsayılanla aktif olur, var olan
 * satırınki değişmez (pasif kaydın yeniden yüklenmesi PR'da soruldu).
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
};
