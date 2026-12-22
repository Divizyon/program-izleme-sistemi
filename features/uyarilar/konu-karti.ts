import type { Gun } from "@/lib/devam";
import type { UyariKonusu } from "@/lib/uyari";
import type { Oturum } from "@/lib/yetki";

import { uyarilarErisimi } from "./erisim";

// Zildeki bildirim ayrıntısının konu kartı: uyarının ekibi ya da katılımcısı.
// Servis app/uyarilar/konu/[id]/route.ts; ekip ve kişi verisini kendi
// özelliklerinden okuyup buraya verir. Katılımcı kartı kişisel veridir: her
// açılış, katılımcı detayıyla aynı akışta erişim kaydına yazılır; kayıt
// yazılamazsa kart gösterilmez.

export interface EkipKarti {
  tur: "ekip";
  ad: string;
  uye: number;
  oran: number | null;
  /** Son sprint − önceki sprint, tam puan. */
  fark: number | null;
  kritik: number;
  /** Bu haftaya kadar planlanan ve tamamlanan iş; okunamadıysa null. */
  uretim: { tamamlanan: number; plan: number } | null;
  haftalik: { hafta: number; oran: number | null }[];
}

export interface KisiKarti {
  tur: "katilimci";
  ad: string;
  ekip: string | null;
  oranMetni: string;
  katildi: number;
  mazeretli: number;
  katilmadi: number;
  /** Gerçekleşen son etkinlikler, yeniden eskiye. */
  sonEtkinlikler: { id: string; ad: string; gun: Gun; sonuc: string }[];
}

export type KonuKarti = EkipKarti | KisiKarti;

/** Kart ya da neden gösterilemediği (HTTP durumu). */
export type KartSonucu =
  { durum: 200; kart: KonuKarti } | { durum: 401 | 403 | 404 | 503 };

export async function konuKartiniGetir({
  oturum,
  uyariId,
  konuOku,
  ekipKarti,
  kisiKarti,
}: {
  oturum: Oturum;
  uyariId: string;
  /** Açık uyarının konusu; izin yoksa "yetkisiz", uyarı yoksa null. */
  konuOku: (uyariId: number) => Promise<UyariKonusu | "yetkisiz" | null>;
  ekipKarti: (ekipId: string) => Promise<KartSonucu>;
  kisiKarti: (kisiId: string) => Promise<KartSonucu>;
}): Promise<KartSonucu> {
  const erisim = uyarilarErisimi(oturum);
  if (erisim !== 200) return { durum: erisim };
  if (!/^\d{1,15}$/.test(uyariId)) return { durum: 404 };
  const konu = await konuOku(Number(uyariId));
  if (konu === "yetkisiz") return { durum: 403 };
  if (konu?.tur === "ekip") return ekipKarti(konu.id);
  if (konu?.tur === "katilimci") return kisiKarti(konu.id);
  return { durum: 404 };
}
