import "server-only";

import type { YetkinlikEsigi } from "@/lib/ilerleme-isareti";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { gecerliEsikler } from "@/lib/yetkinlik-esigi";

/**
 * Yetkinliklerin geçerli "ilerleme yok" eşikleri (E5-T06), kullanıcının
 * oturumuyla; yetkiyi RLS verir (ortak.has_permission ... 'read'). Eşik
 * ekranı ve işaretleme (E5-T07 bağlantısı) buradan okur. Her istekte okunur,
 * önbelleğe alınmaz: eşik değişince işaretler bir sonraki çizimde yenilenir.
 *
 * Okunamazsa hata fırlatır; çağıran varsayılana mı düşeceğine karar verir.
 */
export async function yetkinlikEsikleriniOku(): Promise<YetkinlikEsigi[]> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("izleme")
    .from("competency_thresholds")
    .select("id, competency_id, value, set_at")
    .order("set_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw new Error(`Eşikler okunamadı: ${error.message}`);
  return gecerliEsikler(data ?? []);
}
