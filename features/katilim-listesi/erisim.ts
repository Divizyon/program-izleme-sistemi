import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Rol,
} from "@/lib/yetki";

// Katılımcı devam listesi bireysel veri gösterir: yalnızca program ekibi açar,
// Direktörlük ve diğer roller 403 alır (T-21.0, Kural 5 ve 6). Sonuç
// lib/yetki.ts'ten gelir.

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
