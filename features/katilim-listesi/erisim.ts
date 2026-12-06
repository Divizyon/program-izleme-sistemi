import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Rol,
} from "@/lib/yetki";

// Katılımcı devam listesi kişiye ait veri gösterir. Tek rol Direktörlük
// (`direktor`, PO kararı 5 Aralık); o açar, rolü olmayan hesap 403 alır.
// Kural lib/yetki.ts'te; burada yazılmaz.

export type Oturum = { rol: Rol | null } | null;

export function katilimciListesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_listesi.adres);
}

/**
 * Oturumdaki kullanıcının rolü.
 *
 * Oturum altyapısı (Supabase sunucu istemcisi, getUser() ve rolün okunması)
 * henüz repoda yok; CSV ekranındaki gibi gelene kadar oturum yok sayılır ve
 * liste kimseye açılmaz (401). Altyapı gelince bu fonksiyon getUser() ile
 * bulunan kullanıcının rolünü rolCoz() ile dönecek.
 */
export async function oturumuOku(): Promise<Oturum> {
  return null;
}
