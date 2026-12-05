import "server-only";

import type { ErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import { servisIstemcisi } from "@/lib/supabase/servis";

/**
 * Erişim kaydını izleme.participant_access_log'a yazar. Tabloya yalnızca
 * service_role yazar (divizyon-veri#47); kullanıcının oturumuyla yazılamaz.
 *
 * Yazılamazsa (anahtar yok, ağ ya da veritabanı hatası) hata fırlatır;
 * çağıran ekran bu durumda veriyi göstermez.
 */
export const erisimKaydiDeposu: ErisimKaydiDeposu = {
  async ekle({ kullaniciId, katilimciId, ekran, zaman }) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("participant_access_log")
      .insert({
        user_id: kullaniciId,
        participant_id: katilimciId,
        screen: ekran,
        accessed_at: zaman.toISOString(),
      });
    if (error) {
      throw new Error(`Erişim kaydı yazılamadı: ${error.message}`);
    }
  },
};
