import "server-only";

import {
  sonGuncellemeyiBicimle,
  type SonGuncellemeVerisi,
} from "@/lib/son-guncelleme";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/**
 * Verilen kaynak (varsayılan 'gunluk') için izleme.import_log tablosundan son
 * güncelleme kaydını kullanıcının oturumuyla (RLS) okur (T-24.1).
 * Kayıt yoksa ya da okuma başarısız olursa ekranı kırmadan "Henüz güncelleme
 * kaydı yok" döner.
 */
export async function sonGuncellemeyiOku(
  kaynak: "gunluk" | "degerlendirme" | "marketplace" | "clickup" = "gunluk",
): Promise<SonGuncellemeVerisi> {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("izleme")
    .from("import_log")
    .select("finished_at, started_at, result")
    .eq("source", kaynak)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) return sonGuncellemeyiBicimle(null);
  return sonGuncellemeyiBicimle(data);
}
