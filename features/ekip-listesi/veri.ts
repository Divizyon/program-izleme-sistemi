import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Ekip listesinin verisi lib/ekip-listesi-oku.ts'te (Program İlerlemesi de
// kullanır); ekranın dosyaları ./veri'den almaya devam etsin diye buradan da
// dışa verilir.
export { ekipListesiVerisiniOku } from "@/lib/ekip-listesi-oku";

/**
 * Kart detayında gösterilen açıklama (T-54.2): izleme.tasks.description_markdown,
 * yalnızca o kart için ve kullanıcının oturumuyla (RLS). Okunamazsa "hata",
 * açıklama yoksa null.
 */
export async function kartAciklamasiniOku(
  kartId: string,
): Promise<string | null | "hata"> {
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("izleme")
    .from("tasks")
    .select("description_markdown")
    .eq("source_record_id", kartId)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();
  if (error) return "hata";
  return data?.description_markdown ?? null;
}
