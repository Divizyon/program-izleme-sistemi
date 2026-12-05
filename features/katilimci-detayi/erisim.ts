import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Rol,
} from "@/lib/yetki";

// Katılımcı detay ekranı ve servisi aynı kontrolden geçer (T-23.2).
// Hangi rolün göreceğine lib/yetki.ts karar verir; burada kural yazılmaz.

export type Oturum = { rol: Rol | null } | null;

export function katilimciDetayiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_detayi.adres);
}

/**
 * Oturumdaki kullanıcının rolü.
 *
 * Oturum altyapısı (Supabase sunucu istemcisi, getUser() ve
 * users.kullanici_rol okuması) henüz repoda yok. Gelene kadar oturum yok
 * sayılır: ekran ve servis kimseye açılmaz (401). İmza
 * features/katilim-csv/erisim.ts ile aynı; altyapı gelince ikisi birlikte
 * lib/'e taşınacak.
 */
export async function oturumuOku(): Promise<Oturum> {
  return null;
}
