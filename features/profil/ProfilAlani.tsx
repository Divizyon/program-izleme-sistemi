import { ProfilDugmesi } from "./ProfilDugmesi";
import { profiliOku } from "./veri";

/**
 * Üst bardaki profil alanı (181, 195). Oturum ve rol sunucuda okunur; rolü
 * olmayan ya da oturumu olmayan hesapta (giriş ekranı, 403) hiçbir şey
 * çizilmez. Çerez okuduğu için layout'ta <Suspense> içinde durur.
 *
 * `cikis`: oturumu kapatan Server Action. Oturum özelliğinde durur
 * (features/oturum/actions.ts · cikisYap); bir özellik başka bir özelliği
 * içe aktarmadığı için layout buraya prop olarak geçirir.
 */
export async function ProfilAlani({ cikis }: { cikis: () => Promise<void> }) {
  const profil = await profiliOku();
  if (!profil) return null;
  return <ProfilDugmesi profil={profil} cikis={cikis} />;
}
