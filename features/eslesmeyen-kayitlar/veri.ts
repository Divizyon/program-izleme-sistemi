import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { kayitOlustur, type EslesmeyenKayit } from "./liste";

/**
 * Eşleşmeyen kayıtları izleme.unmatched_records_list görünümünden kullanıcının
 * oturumuyla okur; yetkiyi RLS verir. Görünüm security_invoker; eşleşen ve
 * kaynakta silinen kayıtları kendisi ayıklar (T-17.1).
 *
 * Kayıt özeti (summary) de okunur; kişi bilgisi içeren satırlar için erişim
 * kaydını erisim.ts yazar (T-17.2, PO kararı 8 Aralık).
 *
 * Okunamazsa (yetki, ağ ya da veritabanı hatası) null döner; ekran "veri
 * okunamadı" der. Hata ayrıntısı kullanıcıya gösterilmez.
 */
export async function eslesmeyenKayitlariOku(): Promise<
  EslesmeyenKayit[] | null
> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("izleme")
    .from("unmatched_records_list")
    .select(
      "id, source, source_record_id, field, reason, status, first_seen_at, summary",
    );
  if (error || !data) return null;
  return data.map(kayitOlustur).filter((k): k is EslesmeyenKayit => k !== null);
}
