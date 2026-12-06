import type { Ekran } from "@/lib/yetki";

// Bireysel veri erişim kaydı (T-23.2): kim, ne zaman, hangi katılımcıya baktı.
// Kişisel veriye her erişim kayda geçer (PO kararı, 5 Aralık 2026).
// Kayıtlar yalnızca eklenir; arayüzde güncelleme ve silme yoktur.
//
// Bireysel veri gösteren her ekran bu arayüzü kullanır. Gerçek depo
// lib/supabase/erisim-kaydi-deposu.ts'te (server-only, service_role).

export interface ErisimKaydi {
  kullaniciId: string;
  katilimciId: string;
  ekran: Ekran;
  zaman: Date;
}

export interface ErisimKaydiDeposu {
  ekle(kayit: ErisimKaydi): Promise<void>;
}

/**
 * Birden çok katılımcıyı aynı anda gösteren ekranlar (ör. devam listesi) için:
 * kayıtların hepsi tek istekle yazılır. Ya hepsi yazılır ya hiçbiri; yarım
 * kayıtla ekran gösterilmez.
 */
export interface TopluErisimKaydiDeposu {
  ekleHepsi(kayitlar: readonly ErisimKaydi[]): Promise<void>;
}
