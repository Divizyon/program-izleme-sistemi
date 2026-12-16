import "server-only";

import type { Gun } from "@/lib/devam";
import { istanbulGunu } from "@/lib/devam";
import { KAYNAKLAR, SAYILAN_MODLAR } from "@/lib/kaynak-durumu";
import { kaynakOkumalariniOku } from "@/lib/kaynak-durumu-oku";
import { raporVeriTarihi } from "@/lib/rapor-kurallari";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Raporlar ekranının verisi (E9-T01). İkisi de kullanıcının oturumuyla, RLS
// altında ve aynı anda okunur; kişi verisi okunmaz.
//
//   - Verinin toplanmaya başladığı gün: ClickUp'ın günlük kopyasının (Epic 1,
//     izleme.import_log) ilk başarılı ya da kısmi başarılı senkron çalışması.
//     Kart: "günlük ClickUp kopyası 2 Aralık'ta başladı".
//   - Verinin tarihi: kaynakların import_log'daki son çalışmalarının en eskisi.

/** Okunamazsa ya da hiç çalışma yoksa null: ay seçici veri yok der. */
async function veriBaslanginiOku(): Promise<Gun | null> {
  try {
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("izleme")
      .from("import_log")
      .select("started_at")
      .eq("source", "clickup")
      .in("mode", [...(SAYILAN_MODLAR.clickup ?? [])])
      .in("result", ["success", "partial"])
      .order("started_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error || data === null) return null;
    return istanbulGunu(new Date(data.started_at));
  } catch {
    return null;
  }
}

export interface RaporlarVerisi {
  veriBaslangici: Gun | null;
  veriTarihi: Date | null;
}

/** Başlangıç ve kaynak okumaları birbirini beklemez. */
export async function raporlarVerisiniOku(): Promise<RaporlarVerisi> {
  const [veriBaslangici, kaynaklar] = await Promise.all([
    veriBaslanginiOku(),
    kaynakOkumalariniOku(),
  ]);
  const veriTarihi = raporVeriTarihi(
    KAYNAKLAR.map(({ kaynak }) => {
      const okuma = kaynaklar[kaynak];
      return okuma.durum === "tamam" ? okuma.satir : null;
    }),
  );
  return { veriBaslangici, veriTarihi };
}
