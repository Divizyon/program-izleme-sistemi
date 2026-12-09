import "server-only";

import type {
  ErisimKaydi,
  ErisimKaydiDeposu,
  EslesmeyenErisimKaydi,
  EslesmeyenErisimKaydiDeposu,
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

/** Eşleşmeyen kayıt satırı: participant_id boş, unmatched_record_id dolu. */
function eslesmeyenSatiri({
  kullaniciId,
  eslesmeyenKayitId,
  ekran,
  zaman,
}: EslesmeyenErisimKaydi) {
  return {
    user_id: kullaniciId,
    unmatched_record_id: eslesmeyenKayitId,
    screen: ekran,
    accessed_at: zaman.toISOString(),
  };
}

type Satir = ReturnType<typeof satir> | ReturnType<typeof eslesmeyenSatiri>;

async function satirlariYaz(satirlar: readonly Satir[]): Promise<void> {
  if (satirlar.length === 0) return;
  // Tek insert tek ifadedir: ya bütün satırlar yazılır ya hiçbiri.
  const { error } = await servisIstemcisi()
    .schema("izleme")
    .from("participant_access_log")
    .insert([...satirlar]);
  if (error) {
    throw new Error(`Erişim kaydı yazılamadı: ${error.message}`);
  }
}

const yaz = (kayitlar: readonly ErisimKaydi[]) =>
  satirlariYaz(kayitlar.map(satir));

export const erisimKaydiDeposu: ErisimKaydiDeposu &
  TopluErisimKaydiDeposu &
  EslesmeyenErisimKaydiDeposu = {
  ekle: (kayit) => yaz([kayit]),
  ekleHepsi: yaz,
  ekleEslesmeyenler: (kayitlar) => satirlariYaz(kayitlar.map(eslesmeyenSatiri)),
};
