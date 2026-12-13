import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { servisIstemcisi } from "@/lib/supabase/servis";
import type { Yetkinlik } from "@/lib/yetkinlik-esigi";

// Eşik ekranının service_role deposu (K4, AGENTS.md): 360 sonuçlarındaki
// yetkinlikler (pizle_360_v1: competency_id, competency_name). Görünüm
// yalnızca service_role'e açık. Çağıran (veri.ts) okumadan önce kişinin
// iznini oturumla kontrol eder. Kişi düzeyinde kolon seçilmez.

const yetkinlikSatiri = z.object({
  competency_id: z.string(),
  competency_name: z.string(),
});

export async function yetkinlikleriOku(): Promise<Yetkinlik[]> {
  // deg360 şeması database.types.ts'te yok (görünümler yalnızca service_role'e
  // açık); satırlar Zod ile doğrulanır.
  const { data, error } = await (servisIstemcisi() as unknown as SupabaseClient)
    .schema("deg360")
    .from("pizle_360_v1")
    .select("competency_id, competency_name");
  if (error) throw new Error(`Yetkinlikler okunamadı: ${error.message}`);
  const harita = new Map<string, string>();
  for (const ham of data ?? []) {
    const s = yetkinlikSatiri.safeParse(ham);
    if (s.success) harita.set(s.data.competency_id, s.data.competency_name);
  }
  return [...harita].map(([id, ad]) => ({ id, ad }));
}
