"use server";

import { refresh } from "next/cache";

import { oturumuOku } from "@/lib/oturum";
import {
  kararNotuYaz,
  uyariGuncellemeIzniVar,
} from "@/lib/supabase/uyari-deposu";

import { kararNotuKaydet, type KararNotuSonucu } from "./karar-notu";

/**
 * Karar notu formunun Server Action'ı (E7-T07). Rol ve izin burada yeniden
 * kontrol edilir (form yalnızca yetkili ekranda görünse de); değer Zod ile
 * doğrulanır (karar-notu.ts). Yazma service_role ile depoda
 * (lib/supabase/uyari-deposu.ts · kararNotuYaz).
 *
 * Kayıttan sonra refresh(): ekran notun son hali ve karar durumuyla yeniden
 * çizilir.
 */
export async function kararNotuKaydetEylemi(
  _onceki: KararNotuSonucu,
  form: FormData,
): Promise<KararNotuSonucu> {
  const sonuc = await kararNotuKaydet({
    oturum: await oturumuOku(),
    uyariDegeri: form.get("uyari"),
    notDegeri: form.get("not"),
    izinVar: uyariGuncellemeIzniVar,
    async yaz(g) {
      try {
        return await kararNotuYaz(g);
      } catch (hata) {
        // Not metni ya da kişi bilgisi günlüğe yazılmaz.
        console.error("[uyarilar] karar notu yazılamadı", {
          uyari: g.uyariId,
          mesaj: hata instanceof Error ? hata.message : String(hata),
        });
        throw hata;
      }
    },
  });
  if (sonuc.durum === "kaydedildi") refresh();
  return sonuc;
}
