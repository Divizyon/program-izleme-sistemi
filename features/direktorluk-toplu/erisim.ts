import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Rol,
} from "@/lib/yetki";

// Direktörlük toplu görünümü (T-23.1) toplu veri gösterir: program ekibi ve
// Direktörlük açar, diğer roller 403 alır (Kural 6, rol matrisi). Karar
// lib/yetki.ts'ten gelir; bu dosya yalnızca ekranın adresini verir.

export type Oturum = { rol: Rol | null } | null;

export function direktorlukTopluErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.direktorluk_ozeti.adres);
}

/**
 * Oturumdaki kullanıcının rolü.
 *
 * Oturum altyapısı (Supabase sunucu istemcisi, getUser() ve
 * users.kullanici_rol okuması) henüz repoda yok. Gelene kadar oturum yok
 * sayılır: ekran kimseye açılmaz (401). Altyapı gelince bu fonksiyon
 * getUser() ile bulunan kullanıcının rolünü rolCoz() ile dönecek.
 *
 * Not: CSV ekranındaki oturumuOku() ile aynıdır; özellikler birbirini içe
 * aktarmadığı için (AGENTS.md) altyapı gelince ikisi de lib/'teki ortak
 * fonksiyona bağlanmalı.
 */
export async function oturumuOku(): Promise<Oturum> {
  return null;
}
