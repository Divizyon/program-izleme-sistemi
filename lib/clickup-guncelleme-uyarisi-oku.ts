import "server-only";

import {
  clickupUyarisi,
  type ClickUpUyarisi,
} from "@/lib/clickup-guncelleme-uyarisi";
import { SAYILAN_MODLAR } from "@/lib/kaynak-durumu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/** Sayılan ClickUp senkronları: saatlik ve gece tam (webhook değil). */
const CLICKUP_MODLARI = SAYILAN_MODLAR.clickup ?? ["hourly", "full"];

/**
 * Son bitmiş ClickUp senkronunun uyarısı (E4-T08): izleme.import_log'da
 * source = 'clickup', mode saatlik ya da gece, result boş olmayan en son
 * satır, kullanıcının oturumuyla (RLS). Okunamazsa uyarı göstermez, ekranı
 * kırmaz.
 */
export async function clickupUyarisiniOku(): Promise<ClickUpUyarisi> {
  try {
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("izleme")
      .from("import_log")
      .select("result, rejected")
      .eq("source", "clickup")
      .in("mode", [...CLICKUP_MODLARI])
      .not("result", "is", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return { tur: "yok" };
    return clickupUyarisi(data);
  } catch {
    return { tur: "yok" };
  }
}
