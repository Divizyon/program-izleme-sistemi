import "server-only";

import { cache } from "react";

import type { SupabaseClient } from "@supabase/supabase-js";

import { FONKSIYON_YOK, YOKLAMA_ARALIGI_MS } from "@/lib/supabase/kabuk";
import { servisIstemcisi } from "@/lib/supabase/servis";

// Bir ekranın bütün görünüm okumaları tek yanıtta (divizyon-veri ·
// izleme.degerlendirme_ekrani, izleme.talep_ekrani). service_role ile okunur:
// çağıran önce kullanıcının iznini kontrol eder.

const yokBitis = new Map<string, number>();

/**
 * Görünüm adı → satırlar; aynı çizimde bir kez. Fonksiyon henüz yoksa
 * undefined: çağıran görünümleri tek tek okur. Başka hata fırlatılır.
 */
export const ekranOkumasi = cache(
  async (
    fonksiyon: "degerlendirme_ekrani" | "talep_ekrani",
  ): Promise<Record<string, unknown[]> | undefined> => {
    if (performance.now() < (yokBitis.get(fonksiyon) ?? 0)) return undefined;
    const { data, error } = await (
      servisIstemcisi() as unknown as SupabaseClient
    )
      .schema("izleme")
      .rpc(fonksiyon);
    if (error?.code === FONKSIYON_YOK) {
      yokBitis.set(fonksiyon, performance.now() + YOKLAMA_ARALIGI_MS);
      return undefined;
    }
    if (error) throw new Error(`${fonksiyon} okunamadı: ${error.message}`);
    return data as Record<string, unknown[]>;
  },
);
