import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  OLGUNLUK_GECMISI_GORUNUMU,
  OLGUNLUK_GECMISI_KOLONLARI,
  OLGUNLUK_GECMISI_SEMASI,
  olgunlukGecmisiniOku,
  type OlgunlukOkumaBagimliliklari,
  type OlgunlukOkumaSonucu,
} from "@/lib/marketplace-olgunluk-gecmisi";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { marketplaceBagimliliklari } from "@/lib/supabase/marketplace-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";

// Marketplace olgunluk geçmişi görünümünün veritabanı işleri (T-4.5, K4).
//
// Olgunluk geçmişini okuyan her ekran buradaki marketplaceOlgunlukGecmisiniGetir()
// fonksiyonunu kullanır; görünümü kendisi okumaz. Saf kurallar
// lib/marketplace-olgunluk-gecmisi.ts'te.
//
// - İzin ürün okumasıyla aynı: getClaims() ve
//   ortak.has_permission('izleme', 'marketplace', 'read'). İzin yoksa görünüme
//   hiç gidilmez.
// - Görünüm service_role ile okunur. Kişi kolonu sorguda seçilmez.

/** Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** marketplace şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function marketplace(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(
    OLGUNLUK_GECMISI_SEMASI,
  );
}

export const olgunlukBagimliliklari: OlgunlukOkumaBagimliliklari = {
  izinVar: () => marketplaceBagimliliklari.izinVar(),

  async oku() {
    // PostgREST 1000 satırda keser; sıra kesin (product_id, changed_at,
    // event_id) olsun ki sayfalar arasında satır atlanmasın.
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      marketplace()
        .from(OLGUNLUK_GECMISI_GORUNUMU)
        .select(OLGUNLUK_GECMISI_KOLONLARI.join(", "))
        .order("product_id", { ascending: true })
        .order("changed_at", { ascending: true })
        .order("event_id", { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(
        `${OLGUNLUK_GECMISI_GORUNUMU} okunamadı: ${hata.message}`,
      );
    }
    return satirlar;
  },
};

/** Ekran açılışı ve "Yenile" için tek giriş noktası. */
export function marketplaceOlgunlukGecmisiniGetir(): Promise<OlgunlukOkumaSonucu> {
  return olgunlukGecmisiniOku(olgunlukBagimliliklari);
}
