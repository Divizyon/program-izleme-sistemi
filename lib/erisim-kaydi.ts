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

/**
 * Eşleşmeyen kaydın kişi bilgisine (kayıt özeti: ad, e-posta) erişim (T-17.2).
 * Eşleşmeyen kaydın katılımcı kimliği yoktur; kayıt eşleşmeyen kaydın
 * kimliğiyle yazılır (participant_access_log.unmatched_record_id,
 * divizyon-veri 20261211034000). Yalnızca kişi bilgisi gösterilen satırlar
 * için yazılır.
 */
export interface EslesmeyenErisimKaydi {
  kullaniciId: string;
  /** izleme.unmatched_records.id */
  eslesmeyenKayitId: number;
  ekran: Ekran;
  zaman: Date;
}

/** Ekranda görünen satırların kayıtları tek istekle; ya hepsi ya hiçbiri. */
export interface EslesmeyenErisimKaydiDeposu {
  ekleEslesmeyenler(kayitlar: readonly EslesmeyenErisimKaydi[]): Promise<void>;
}

/**
 * Etkinlik detayındaki ad listelerinin açılışı (E10-T04). Açılış başına tek
 * satır yazılır; kişi kolonları (participant_id, unmatched_record_id) boş
 * kalır, çünkü Luma'daki adların kişi kimliği yoktur ve boş listenin açılışı
 * da kayda geçer (Teknik Liderlik, 12 Aralık; divizyon-veri#235).
 */
export interface EtkinlikErisimKaydi {
  /** Listeyi açan kullanıcı. */
  kullaniciId: string;
  /** Listesi açılan etkinlik (ortak.events.id). */
  etkinlikId: string;
  ekran: "etkinlik_detayi";
  zaman: Date;
}

export interface EtkinlikErisimKaydiDeposu {
  ekleEtkinlik(kayit: EtkinlikErisimKaydi): Promise<void>;
}

/**
 * Erişim kayıtları ekranının açılışı (E5-T09, Kural 5). Açılış başına tek satır
 * yazılır; kişi kolonları boş kalır. Kişi başına yazılsa her görüntüleme aynı
 * listeye 50'ye kadar satır eklerdi (Teknik Liderlik, 15 Aralık; etkinlik
 * detayı ve Uyarılar ile aynı kural; divizyon-veri#270).
 */
export interface AcilisErisimKaydi {
  /** Ekranı açan kullanıcı. */
  kullaniciId: string;
  /** Uyarılar (E7-T04): katılımcı adları görünür; PO Sıla Ergezen, 15 Aralık. */
  ekran: "erisim_kayitlari" | "uyarilar" | "katilimci_tum_listesi";
  zaman: Date;
}

export interface AcilisErisimKaydiDeposu {
  ekleAcilis(kayit: AcilisErisimKaydi): Promise<void>;
}

/**
 * Bireysel veri gösteren her ekranın erişim kaydına yazdığı `screen` değeri
 * (izleme.participant_access_log.screen; divizyon-veri docs/izleme/erisim-kaydi.md).
 * Yeni bir bireysel ekran bu tabloya eklenmeden eklenemez: erisim-kaydi.test.ts
 * EKRANLAR'daki her "bireysel" ekranın burada olduğunu denetler (E5-T09,
 * US-5.5.3: kişi düzeyi sonuç her açıldığında kayıt).
 *
 * Ekip detayı (ekip_360_detayi) 360° sonuçlarıyla aynı değeri yazar; veritabanı
 * kısıtında ayrı bir değeri yoktur. Erişim kayıtları ekranı da katılımcı
 * adlarını gösterdiği için kayıt yazar (Kural 5): açılış başına tek satır,
 * kişi kolonları boş; değer veritabanı kısıtına divizyon-veri#270
 * (20261215180000) ile eklenir.
 */
export const ERISIM_KAYDI_EKRANI = {
  katilimci_listesi: "katilimci_listesi",
  katilimci_detayi: "katilimci_detayi",
  katilimci_haftalik_degisim: "katilimci_haftalik_degisim",
  uretim_urunleri: "uretim_urunleri",
  degerlendirme_360: "degerlendirme_360",
  ekip_360_detayi: "degerlendirme_360",
  erisim_kayitlari: "erisim_kayitlari",
  // Uyarılar (E7-T04): katılımcı uyarısında kişi adı görünür; açılış başına
  // tek satır, kişi kolonları boş (divizyon-veri#267, 20261215150000).
  uyarilar: "uyarilar",
  // Katılımcı listesi V1 (z8r3fedvdk): adlar ve oranlar; açılış başına tek
  // satır, kişi kolonları boş (divizyon-veri migration'ı gerekli).
  katilimci_tum_listesi: "katilimci_tum_listesi",
} as const satisfies Partial<Record<Ekran, string | null>>;
