import "server-only";

import { SAYILAN_MODLAR } from "@/lib/kaynak-durumu";
import { buIstektekiOkuma } from "@/lib/okuma-logu";
import {
  okumaAnindanGuncelleme,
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

/**
 * Kaynağın son BAŞARILI güncellemesi (T-52.2, AC-52.3): izleme.import_log'da
 * result 'success' ya da 'partial' olan en son satır, kullanıcının oturumuyla
 * (RLS). 'partial' (bazı kayıtlar reddedildi ama veri geldi) de güncelleme
 * sayılır; ekran yanında "Bazı kayıtlar alınamadı." uyarısını gösterir
 * (Selçuk, 10 Aralık).
 * ClickUp için yalnızca saatlik ve gece tam senkronu sayılır
 * (SAYILAN_MODLAR); webhook satırları karışmaz. Okunamazsa "Henüz güncelleme
 * kaydı yok" döner, ekranı kırmaz.
 */
/** Son başarılı güncelleme sayılan import_log.result değerleri. */
export const SAYILAN_SONUCLAR = ["success", "partial"] as const;

export async function sonBasariliGuncellemeyiOku(
  kaynak: "gunluk" | "degerlendirme" | "marketplace" | "clickup",
): Promise<SonGuncellemeVerisi> {
  try {
    const supabase = await sunucuIstemcisi();
    let sorgu = supabase
      .schema("izleme")
      .from("import_log")
      .select("finished_at, started_at, result, rejected")
      .eq("source", kaynak)
      .in("result", [...SAYILAN_SONUCLAR]);
    const modlar = SAYILAN_MODLAR[kaynak];
    if (modlar) sorgu = sorgu.in("mode", [...modlar]);
    const { data, error } = await sorgu
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return sonGuncellemeyiBicimle(null);
    return sonGuncellemeyiBicimle(data);
  } catch {
    return sonGuncellemeyiBicimle(null);
  }
}

/**
 * Ekran okumasından sonra çağrılır: bu istekteki okuma başarılıysa okumanın
 * anı, değilse import_log'daki son başarılı okuma (Performans 2, Selçuk
 * 13 Aralık). Okumayla paralel değil, okumadan sonra çağrılmalı.
 */
export async function okumaGuncellemesi(
  kaynak: "gunluk" | "marketplace",
): Promise<SonGuncellemeVerisi> {
  return (
    okumaAnindanGuncelleme(buIstektekiOkuma(kaynak)) ??
    sonBasariliGuncellemeyiOku(kaynak)
  );
}
