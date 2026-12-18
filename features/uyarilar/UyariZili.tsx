import { oturumuOku } from "@/lib/oturum";
import { acikUyariSayisiniOku } from "@/lib/supabase/uyari-deposu";

import { UyariZiliDugmesi } from "./UyariZiliDugmesi";
import { zilGorunur } from "./zil";

/**
 * Üst bardaki zil (195). Uyarılar ekranını görebilen role çizilir; yanında
 * açık uyarı sayısı (son hesaplama; hesaplama tetiklenmez). Liste, modal
 * açılınca okunur (actions.ts · zilUyarilariniGetir). Oturum okuduğu için
 * layout'ta <Suspense> içinde durur; kişiye özel değildir ama oturuma
 * bağlıdır, paylaşılan önbelleğe girmez.
 */
export async function UyariZili() {
  const oturum = await oturumuOku();
  if (!zilGorunur(oturum)) return null;
  const sayi = await acikUyariSayisiniOku();
  return <UyariZiliDugmesi sayi={sayi} />;
}
