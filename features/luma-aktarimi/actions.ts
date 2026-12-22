"use server";

import { refresh, updateTag } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import { LUMA_ETIKETI } from "@/lib/ozet-onbellegi";
import { lumaAktarimiYap } from "@/lib/supabase/luma-deposu";

import { lumaCsvsiniAktar, type AktarSonucu } from "./aktar";

/**
 * Luma CSV'si "İçe aktar" formunun Server Action'ı (E10-T06). Rol burada
 * yeniden kontrol edilir (form yalnızca yetkili ekranda görünse de); aktarım
 * service_role ile tek işlemde yapılır (izleme.import_luma_registrations).
 * Aktarımdan sonra refresh(): etkinlik ekranı yeni kayıt sayılarıyla çizilir.
 */
export async function lumaCsvsiniAktarEylemi(
  _onceki: AktarSonucu,
  form: FormData,
): Promise<AktarSonucu> {
  const sonuc = await lumaCsvsiniAktar({
    oturum: await oturumuOku(),
    etkinlikDegeri: form.get("etkinlik"),
    dosya: form.get("dosya"),
    aktar: lumaAktarimiYap,
  });
  if (sonuc.durum === "aktarildi") {
    updateTag(LUMA_ETIKETI);
    refresh();
  }
  return sonuc;
}
