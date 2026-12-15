import "server-only";

import type {
  AcilisErisimKaydi,
  AcilisErisimKaydiDeposu,
  ErisimKaydi,
  ErisimKaydiDeposu,
  EslesmeyenErisimKaydi,
  EslesmeyenErisimKaydiDeposu,
  EtkinlikErisimKaydi,
  EtkinlikErisimKaydiDeposu,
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

/**
 * Etkinlik ad listesi açılışı (E10-T04): kişi kolonları boş, event_id dolu.
 * Etkinlik kimliği ortak.events.id (bigint); sayıya çevrilemezse yazılmaz.
 */
function etkinlikSatiri({
  kullaniciId,
  etkinlikId,
  ekran,
  zaman,
}: EtkinlikErisimKaydi) {
  const eventId = Number(etkinlikId);
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    throw new Error(`Etkinlik kimliği geçersiz: ${etkinlikId}`);
  }
  return {
    user_id: kullaniciId,
    event_id: eventId,
    screen: ekran,
    accessed_at: zaman.toISOString(),
  };
}

/** Ekran açılışı (E5-T09): açılış başına tek satır, kişi kolonları boş. */
function acilisSatiri({ kullaniciId, ekran, zaman }: AcilisErisimKaydi) {
  return {
    user_id: kullaniciId,
    screen: ekran,
    accessed_at: zaman.toISOString(),
  };
}

type Satir =
  | ReturnType<typeof satir>
  | ReturnType<typeof eslesmeyenSatiri>
  | ReturnType<typeof etkinlikSatiri>
  | ReturnType<typeof acilisSatiri>;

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
  EslesmeyenErisimKaydiDeposu &
  EtkinlikErisimKaydiDeposu &
  AcilisErisimKaydiDeposu = {
  ekle: (kayit) => yaz([kayit]),
  ekleHepsi: yaz,
  ekleEslesmeyenler: (kayitlar) => satirlariYaz(kayitlar.map(eslesmeyenSatiri)),
  ekleEtkinlik: (kayit) => satirlariYaz([etkinlikSatiri(kayit)]),
  ekleAcilis: (kayit) => satirlariYaz([acilisSatiri(kayit)]),
};
