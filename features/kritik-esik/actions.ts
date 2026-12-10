"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { kritikEsigiKaydet, type KaydetSonucu } from "./kaydet";

/**
 * Kritik eşik formunun Server Action'ı (T-25.1). Rol burada yeniden kontrol
 * edilir (form yalnızca yetkili ekranda görünse de). Ekleme kullanıcının
 * oturumuyla yapılır; RLS ve tablodaki check ikinci kez korur.
 *
 * Kayıttan sonra refresh(): istemci yönlendiricisi yenilenir, eşiği kullanan
 * ekranlar (ekip özeti) yeni eşikle çizilir; sayfa baştan yüklenmez (T-25.2).
 */
export async function kritikEsigiKaydetEylemi(
  _onceki: KaydetSonucu,
  form: FormData,
): Promise<KaydetSonucu> {
  const sonuc = await kritikEsigiKaydet({
    oturum: await oturumuOku(),
    formDegeri: form.get("esik"),
    async ekle(satir) {
      const supabase = await sunucuIstemcisi();
      const { error } = await supabase
        .schema("izleme")
        .from("critical_thresholds")
        .insert(satir);
      if (error) {
        // Anahtar ya da kişisel veri yazılmaz.
        console.error("[kritik-esik] kayıt hatası", {
          kod: error.code,
          mesaj: error.message,
        });
        throw new Error(error.message);
      }
    },
  });
  if (sonuc.durum === "kaydedildi") refresh();
  return sonuc;
}
