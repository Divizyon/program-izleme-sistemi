import { oturumuOku } from "@/lib/oturum";
import { programIzlemeyeGirebilir } from "@/lib/yetki";

import { EkranTuruDugmesi } from "./EkranTuruDugmesi";

/**
 * Zilin solundaki soru işareti (z8r3feet64): görüntülenen ekranın turunu
 * başlatır. Oturumu ya da rolü olmayana (giriş, 403) çizilmez; oturum okuduğu
 * için layout'ta <Suspense> içinde durur.
 */
export async function EkranTuru() {
  const oturum = await oturumuOku();
  if (!programIzlemeyeGirebilir(oturum?.rol ?? null)) return null;
  return <EkranTuruDugmesi />;
}
