"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  uyariAyarGuncellemeIzniVar,
  uyariTurAyariniOku,
  uyariTurunuGuncelle,
} from "@/lib/supabase/uyari-deposu";
import {
  uyariAyariniKaydet,
  type AyarKaydetSonucu,
} from "@/lib/uyari-ayarlari";

/**
 * Uyarılar sayfasının ayarlar bölümünün Server Action'ı (E7-T06). Rol ve
 * izin burada yeniden kontrol edilir; girdi Zod ile çözülür
 * (lib/uyari-ayarlari.ts). Aç / kapat ve Epic 7 eşiği service_role ile
 * alert_types'a (uyari-deposu.ts), devam eşiği kullanıcının oturumuyla
 * critical_thresholds'a yazılır (RLS).
 *
 * Kayıttan sonra refresh(): sayfa sunucuda yeniden çizilir; açılışta çalışan
 * hesaplama (E7-T01) yeni ayarla yeniden çalışır. Uyarılar listesi "Yenile"ye
 * basmadan güncellenir; eşiği kullanan ekranlar açıldıklarında yeni değeri
 * okur.
 */
export async function uyariAyariniKaydetEylemi(
  _onceki: AyarKaydetSonucu,
  form: FormData,
): Promise<AyarKaydetSonucu> {
  const sonuc = await uyariAyariniKaydet({
    oturum: await oturumuOku(),
    form: Object.fromEntries(
      [...form.entries()].filter(([, d]) => typeof d === "string"),
    ),
    bagimliliklar: {
      guncellemeIzniVar: uyariAyarGuncellemeIzniVar,
      turuOku: uyariTurAyariniOku,
      turuGuncelle: uyariTurunuGuncelle,
      async devamEsigiEkle(satir) {
        const { error } = await (
          await sunucuIstemcisi()
        )
          .schema("izleme")
          .from("critical_thresholds")
          .insert(satir);
        if (error) {
          // Anahtar ya da kişisel veri yazılmaz.
          console.error("[uyari-ayarlari] devam eşiği kaydı", {
            kod: error.code,
          });
          throw new Error(error.message);
        }
      },
    },
  });
  if (sonuc.durum === "kaydedildi") refresh();
  return sonuc;
}
