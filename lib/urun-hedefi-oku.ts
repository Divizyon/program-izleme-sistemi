import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import type { HedefSatiri } from "@/lib/urun-hedefi";

/**
 * Bir program döneminin ürün hedefi satırları (E6-T09), izleme.product_targets'tan
 * kullanıcının oturumuyla; yetkiyi RLS verir (ortak.has_permission ...
 * 'product_targets', 'read'). Geçerli hedef ve geçmiş lib/urun-hedefi.ts'te
 * hesaplanır. Her istekte okunur, önbelleğe alınmaz.
 *
 * Anahtar program döneminin ilk iterasyonudur (ProgramDonemi.anahtar). Başka
 * iterasyonlara girilmiş eski (iterasyon başına) satırlar okunmaz.
 *
 * Okunamazsa null döner: ekran "Hedef girilmedi" demez, hata gösterir; böylece
 * okuma hatası hedefin girilmediği sanılmaz.
 */
export async function urunHedefiSatirlariniOku(
  programAnahtari: number,
): Promise<HedefSatiri[] | null> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("izleme")
    .from("product_targets")
    .select("id, value, set_by, set_at")
    .eq("iteration_id", programAnahtari)
    .order("set_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) {
    console.error("[urun-hedefi] okuma hatası", { kod: error.code });
    return null;
  }
  return data;
}
