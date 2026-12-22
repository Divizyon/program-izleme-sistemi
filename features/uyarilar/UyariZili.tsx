import { oturumuOku } from "@/lib/oturum";
import { uyarilariOku } from "@/lib/supabase/uyari-deposu";

import { UyariZiliDugmesi } from "./UyariZiliDugmesi";
import { zilGorunur, zilUyarilariniOku } from "./zil";

/**
 * Üst bardaki zil (195). Uyarılar ekranını görebilen role çizilir; açık
 * uyarılar sayfayla birlikte okunur (son hesaplama; hesaplama tetiklenmez),
 * tarayıcı açılışta ayrıca istek atmaz. Oturum okuduğu için
 * layout'ta <Suspense> içinde durur; kişiye özel değildir ama oturuma
 * bağlıdır, paylaşılan önbelleğe girmez.
 */
export async function UyariZili() {
  const oturum = await oturumuOku();
  if (!zilGorunur(oturum)) return null;
  const ilk = await zilUyarilariniOku({
    oturum,
    oku: () => uyarilariOku({ yalnizAcik: true }),
  });
  return <UyariZiliDugmesi ilk={ilk} />;
}
