import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Rol,
} from "@/lib/yetki";

// CSV yükleme ekranı, şablon indirme ve yükleme işlemi aynı kontrolden geçer:
// yalnızca Direktörlük (rol matrisi; katılımı kimin gireceği PO'ya soruldu).
// Sonuç lib/yetki.ts'ten gelir.

export type Oturum = { rol: Rol | null } | null;

export function csvYuklemeErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.csv_yukleme.adres);
}

/**
 * Oturumdaki kullanıcının rolü.
 *
 * Oturum altyapısı (Supabase sunucu istemcisi, getUser() ve
 * rol okuması) henüz repoda yok. Gelene kadar oturum yok
 * sayılır: ekran, şablon ve yükleme kimseye açılmaz (401). Altyapı gelince
 * bu fonksiyon getUser() ile bulunan kullanıcının rolünü rolCoz() ile dönecek.
 */
export async function oturumuOku(): Promise<Oturum> {
  return null;
}
