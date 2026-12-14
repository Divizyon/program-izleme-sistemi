import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Uyarı izni ve ana menüdeki açık uyarı sayısı (E7-T04). Uyarılar sayfası
// (features/uyarilar) ve panel menüsü (features/oturum) ikisi de kullanır;
// özellikler birbirini içe aktarmadığı için burada durur.
//
// izleme.alerts (divizyon-veri#259, E7-T01) yalnızca service_role'e açıktır;
// okumadan önce getClaims() oturumuyla
// ortak.has_permission('izleme', 'alerts', 'read') aranır. Tablo henüz
// database.types.ts'te yok; sorgu tipsiz istemciyle yapılır.

const IZIN_KAYNAGI = "alerts";

/** Tablo henüz yoksa PostgREST'in döndüğü kodlar. */
const TABLO_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** Uyarıları okuma izni; izin okunamazsa hata fırlatır. */
export async function uyariIzniVar(): Promise<boolean> {
  const supabase = await sunucuIstemcisi();
  const { data: dogrulama } = await supabase.auth.getClaims();
  if (!dogrulama?.claims.sub) return false;
  const { data, error } = await supabase.schema("ortak").rpc("has_permission", {
    p_app: "izleme",
    p_resource: IZIN_KAYNAGI,
    p_action: "read",
  });
  if (error) throw new Error(`İzin okunamadı: ${error.message}`);
  return data === true;
}

/**
 * Ana menüdeki sayı: açık uyarı sayısı, yani son hesaplamanın bıraktığı
 * durum. Menü hesaplamayı tetiklemez. İzin yoksa, tablo henüz yoksa ya da
 * okunamazsa null; menü sayı göstermez.
 */
export async function acikUyariSayisiniOku(): Promise<number | null> {
  try {
    if (!(await uyariIzniVar())) return null;
    const { count, error } = await (
      servisIstemcisi() as unknown as SupabaseClient
    )
      .schema("izleme")
      .from("alerts")
      .select("id", { count: "exact", head: true })
      .is("closed_at", null);
    if (error) {
      if (!TABLO_YOK_KODLARI.has(error.code)) {
        console.error("Açık uyarı sayısı okunamadı:", error.code);
      }
      return null;
    }
    return count ?? null;
  } catch {
    return null;
  }
}
