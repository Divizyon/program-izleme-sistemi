import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Ay } from "@/lib/aylik-degisim";
import { kayitAyi } from "@/lib/ay-sonu-kaydi";

// Bir ayın saklanan ay sonu değerleri (E8-T07/T08; E9-T03 aylık değişimi de okur): izleme.monthly_metric_values
// (divizyon-veri 20261217030000). Kullanıcının oturumuyla, RLS altında okunur
// (has_permission('izleme', 'monthly_metric_values', 'read')). Tablo henüz
// database.types.ts'te değil; satırlar Zod ile doğrulanır.

export type OncekiAyOkumasi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      ay: Ay;
      /** metric_key → değer; satırı olmayan metrik yok. */
      degerler: ReadonlyMap<string, { deger: number; kismi: boolean }>;
    };

const satirSemasi = z.object({
  metric_key: z.string(),
  value: z.coerce.number(),
  is_partial: z.boolean(),
});

export async function oncekiAyDegerleriniOku(
  istemci: { schema: (s: "izleme") => unknown },
  ay: Ay,
): Promise<OncekiAyOkumasi> {
  const izleme = istemci.schema("izleme") as ReturnType<
    SupabaseClient["schema"]
  >;
  const { data, error } = await izleme
    .from("monthly_metric_values")
    .select("metric_key, value, is_partial")
    .eq("month", kayitAyi(ay));
  if (error) {
    console.error("[ozet] Ay sonu değerleri okunamadı", { kod: error.code });
    return { durum: "hata" };
  }
  const satirlar = z.array(satirSemasi).safeParse(data);
  if (!satirlar.success) return { durum: "hata" };
  return {
    durum: "tamam",
    ay,
    degerler: new Map(
      satirlar.data.map((s) => [
        s.metric_key,
        { deger: s.value, kismi: s.is_partial },
      ]),
    ),
  };
}
