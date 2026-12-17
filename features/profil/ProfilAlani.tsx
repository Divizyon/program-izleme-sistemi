import { ProfilDugmesi } from "./ProfilDugmesi";
import { profiliOku } from "./veri";

/**
 * Üst bardaki profil alanı (181). Oturum ve rol sunucuda okunur; rolü
 * olmayan ya da oturumu olmayan hesapta (giriş ekranı, 403) hiçbir şey
 * çizilmez. Çerez okuduğu için layout'ta <Suspense> içinde durur.
 */
export async function ProfilAlani() {
  const profil = await profiliOku();
  if (!profil) return null;
  return <ProfilDugmesi profil={profil} />;
}
