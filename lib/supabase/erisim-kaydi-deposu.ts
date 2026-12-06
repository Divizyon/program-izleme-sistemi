import "server-only";

import type {
  ErisimKaydi,
  ErisimKaydiDeposu,
  TopluErisimKaydiDeposu,
} from "@/lib/erisim-kaydi";
import { servisIstemcisi } from "@/lib/supabase/servis";

/**
 * Erişim kaydını izleme.participant_access_log'a yazar. Tabloya yalnızca
 * service_role yazar (divizyon-veri#47); kullanıcının oturumuyla yazılamaz.
 *
 * Yazılamazsa (anahtar yok, ağ ya da veritabanı hatası) hata fırlatır;
 * çağıran ekran bu durumda veriyi göstermez.
 */
function satir({ kullaniciId, katilimciId, ekran, zaman }: ErisimKaydi) {
  return {
    user_id: kullaniciId,
    participant_id: katilimciId,
    screen: ekran,
    accessed_at: zaman.toISOString(),
  };
}

async function yaz(kayitlar: readonly ErisimKaydi[]): Promise<void> {
  if (kayitlar.length === 0) return;
  // Tek insert tek ifadedir: ya bütün satırlar yazılır ya hiçbiri.
  const { error } = await servisIstemcisi()
    .schema("izleme")
    .from("participant_access_log")
    .insert(kayitlar.map(satir));
  if (error) {
    throw new Error(`Erişim kaydı yazılamadı: ${error.message}`);
  }
}

export const erisimKaydiDeposu: ErisimKaydiDeposu & TopluErisimKaydiDeposu = {
  ekle: (kayit) => yaz([kayit]),
  ekleHepsi: yaz,
};
