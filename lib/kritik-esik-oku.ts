import "server-only";

import { cache } from "react";

import { gecerliEsikKayitlardan } from "@/lib/esik-yeniden-hesap";
import type { KritikEsik } from "@/lib/kritik-esik";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/**
 * Geçerli kritik eşiği (T-25.1) izleme.critical_thresholds'tan kullanıcının
 * oturumuyla okur; yetkiyi RLS verir (ortak.has_permission ... 'read').
 * Yalnızca en son satır istenir; seçim kuralı gecerliEsikKayitlardan'da (T-25.2).
 *
 * Durum etiketi gösteren her ekran (US-26–29) eşiği buradan alır. Her istekte
 * okunur; cache() yalnız aynı istekteki çağrıları birleştirir (istekler arası
 * önbellek yok): eşik değişince bir sonraki çizimde etiketler yeni değerle hesaplanır.
 *
 * Satır yoksa ya da okunamazsa (yetki, ağ, veritabanı hatası) varsayılan döner;
 * hesaplar hiçbir zaman eşiksiz kalmaz (docs/kurallar/kritik-esik.md).
 */
export const kritikEsigiOku = cache(async (): Promise<KritikEsik> => {
  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("izleme")
    .from("critical_thresholds")
    .select("id, value, set_at")
    .order("set_at", { ascending: false })
    // set_at eşitse sonra eklenen satır (T-25.2 review notu).
    .order("id", { ascending: false })
    .limit(1);
  return gecerliEsikKayitlardan(error || !data ? [] : data);
});
