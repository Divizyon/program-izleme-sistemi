import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { servisIstemcisi } from "@/lib/supabase/servis";
import type { UyariTuru } from "@/lib/uyari";

// Epic 7 eşiğinin okunması · E7-T01. Eşik izleme.alert_types'ta
// (threshold_value; divizyon-veri#259). Kural fonksiyonları Uyarılar
// sayfasının yenilemesinde, izin kontrolünden sonra çağrılır; tablo
// istemciye kapalı olduğu için service_role ile okunur (K4).
// Ayrı dosyada: uyari-deposu.ts kural listesini içe aktarır, kurallar da bunu.

/**
 * Türün geçerli eşiği; satırı ya da eşiği yoksa null (kural varsayılanı
 * kullanır). Okunamazsa hata fırlatır: kural hata verir, tür
 * "hesaplanmadı" sayılır.
 */
export async function uyariEsiginiOku(tur: UyariTuru): Promise<number | null> {
  const { data, error } = await (servisIstemcisi() as unknown as SupabaseClient)
    .schema("izleme")
    .from("alert_types")
    .select("threshold_value")
    .eq("key", tur)
    .maybeSingle();
  if (error) throw new Error(`Uyarı eşiği okunamadı: ${error.message}`);
  const deger = (data as { threshold_value: number | string | null } | null)
    ?.threshold_value;
  if (deger === null || deger === undefined) return null;
  const sayi = Number(deger);
  return Number.isFinite(sayi) ? sayi : null;
}
