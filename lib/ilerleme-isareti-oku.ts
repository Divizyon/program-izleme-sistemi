import "server-only";

import { cache } from "react";

import { degerlendirme360uOku } from "@/lib/degerlendirme-360-oku";
import { ilerlemeyiHesapla } from "@/lib/degerlendirme-360/ilerleme-hesabi";
import type { IlerlemeVerisi } from "@/lib/ilerleme-isareti";

// "İlerleme yok" işaretlerinin okuma ucu · E6-T05, E7-T03 (A yolu A2,
// Selçuk 15 ve 16 Aralık)
//
// Program İlerlemesi'nin dikkat işaretleri (E6-T05), ana sayfa kartları ve
// E7-T03 uyarısı bu okumayı kullanır. 360 ekranı (E5-T07) ile aynı okuma
// (lib/degerlendirme-360-oku.ts) ve aynı hesap (ilerlemeyiHesapla):
// rol/izin, eşleşmeyen kayıt ve import_log kuralları tek yerde.
//
// - İşaretler ve kırılım dönem sırasına göre, eskiden yeniye
//   (ilerlemeyiHesapla).
// - Kişi gösterilmediği için erişim kaydı yazılmaz (amaç "isaret").
// - Okuma 200 dönmezse (401/403/502/503), eşikler okunamazsa, kişi düzeyi
//   yetkisi yoksa ya da beklenmedik bir hata olursa null döner, fırlatmaz:
//   ekranlar "Gelişim işareti için 360 verisi henüz yok." der.

export const ilerlemeIsaretleriniOku = cache(
  async (): Promise<IlerlemeVerisi | null> => {
    try {
      const { sonuc, esikler } = await degerlendirme360uOku("isaret");
      if (sonuc.durum !== 200) return null;
      return ilerlemeyiHesapla({
        veri: sonuc.veri,
        esikler,
        yetkinlikKimlikleri: sonuc.yetkinlikKimlikleri,
      });
    } catch (hata) {
      console.error("[ilerleme-isareti] okunamadı", {
        mesaj: hata instanceof Error ? hata.message : String(hata),
      });
      return null;
    }
  },
);
