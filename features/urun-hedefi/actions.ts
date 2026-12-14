"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { urunHedefiniKaydet, type KaydetSonucu } from "./kaydet";

/**
 * Ürün hedefi formunun Server Action'ı (E6-T09). Rol burada yeniden kontrol
 * edilir (form yalnızca yetkili ekranda görünse de). Ekleme kullanıcının
 * oturumuyla yapılır; RLS ve tablodaki kısıt ikinci kez korur.
 *
 * Kayıttan sonra refresh(): ekran yeni hedef ve geçmişle yeniden çizilir.
 */
export async function urunHedefiniKaydetEylemi(
  _onceki: KaydetSonucu,
  form: FormData,
): Promise<KaydetSonucu> {
  const sonuc = await urunHedefiniKaydet({
    oturum: await oturumuOku(),
    donemDegeri: form.get("donem"),
    hedefDegeri: form.get("hedef"),
    async ekle(satir) {
      const supabase = await sunucuIstemcisi();
      const { error } = await supabase
        .schema("izleme")
        .from("product_targets")
        .insert(satir);
      if (error) {
        // Anahtar ya da kişisel veri yazılmaz.
        console.error("[urun-hedefi] kayıt hatası", {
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
