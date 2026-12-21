"use server";

import { refresh } from "next/cache";

import { istanbulGunu } from "@/lib/devam";
import { oturumuOku } from "@/lib/oturum";
import { iterasyondanProgram, programDonemleri } from "@/lib/program-secimi";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import { urunHedefiniKaydet, type KaydetSonucu } from "./kaydet";

/**
 * Ürün hedefi formunun Server Action'ı (E6-T09). Rol burada yeniden kontrol
 * edilir (form yalnızca yetkili ekranda görünse de). Gelen anahtarın bir
 * program döneminin ilk iterasyonu olduğu da burada denetlenir. Ekleme kullanıcının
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
    programDegeri: form.get("program"),
    hedefDegeri: form.get("hedef"),
    async programAnahtariMi(anahtar) {
      const supabase = await sunucuIstemcisi();
      const { data, error } = await supabase
        .schema("ortak")
        .from("iterations")
        .select("id, name, starts_on, ends_on");
      if (error) {
        console.error("[urun-hedefi] dönem okuma hatası", { kod: error.code });
        throw new Error(error.message);
      }
      return programDonemleri(
        data.map(iterasyondanProgram),
        istanbulGunu(new Date()),
      ).some((p) => p.anahtar === anahtar);
    },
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
