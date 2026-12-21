"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { type EsikKaydetSonucu, yetkinlikEsiginiKaydet } from "./kaydet";

/**
 * Eşik formunun Server Action'ı (E5-T06). Rol burada yeniden kontrol edilir;
 * ekleme kullanıcının oturumuyla yapılır, RLS ve tablodaki check ikinci kez
 * korur. Kayıttan sonra refresh(): ekran yeni eşikle çizilir.
 */
export async function yetkinlikEsiginiKaydetEylemi(
  _onceki: EsikKaydetSonucu,
  form: FormData,
): Promise<EsikKaydetSonucu> {
  const sonuc = await yetkinlikEsiginiKaydet({
    oturum: await oturumuOku(),
    yetkinlikId: form.get("yetkinlik"),
    formDegeri: form.get("esik"),
    async ekle(satir) {
      const supabase = await sunucuIstemcisi();
      const { error } = await supabase
        .schema("izleme")
        .from("competency_thresholds")
        .insert(satir);
      if (error) {
        // Anahtar ya da kişisel veri yazılmaz.
        console.error("[yetkinlik-esigi] kayıt hatası", {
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
