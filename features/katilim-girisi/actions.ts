"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";

import { katilimGirisiDeposu } from "./depo";
import { katilimiKaydet, type KaydetmeSonucu } from "./giris";

/**
 * Elle katılım formunun Server Action'ı. Rol kontrolü ve Zod doğrulaması
 * katilimiKaydet'te; kayıt kullanıcının oturumuyla yazılır. Kayıt olunca
 * ekran yeniden çizilir ki yeni durumlar listede görünsün.
 */
export async function katilimGirisiKaydet(
  _onceki: KaydetmeSonucu | null,
  form: FormData,
): Promise<KaydetmeSonucu> {
  const sonuc = await katilimiKaydet({
    oturum: await oturumuOku(),
    form,
    depo: katilimGirisiDeposu,
  });
  if (sonuc.durum === "kaydedildi" && sonuc.kaydedilenSayisi > 0) refresh();
  return sonuc;
}
