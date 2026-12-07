"use server";

import { oturumuOku } from "@/lib/oturum";

import { csvYuklemeErisimi } from "./erisim";
import { katilimDeposu } from "./katilim-deposu";
import { yuklemeyiKaydet, type CsvYuklemeSonucu } from "./kaydetme";
import { csvDosyasiniIsle } from "./yukleme";

/**
 * Yükleme formunun Server Action'ı. Önce rol kontrolü (ekran açık olsa bile
 * istek doğrudan gönderilebilir), sonra dosya Zod ile kontrol edilip işlenir
 * ve geçerli satırlar kullanıcının oturumuyla kaydedilir.
 */
export async function csvYukle(
  _onceki: CsvYuklemeSonucu | null,
  form: FormData,
): Promise<CsvYuklemeSonucu> {
  const oturum = await oturumuOku();
  const erisim = csvYuklemeErisimi(oturum);
  if (erisim !== 200) {
    return { durum: "yetkisiz", kod: erisim === 401 ? 401 : 403 };
  }
  // 200 yalnızca oturum varken döner; tip için ayrıca bakılır.
  if (!oturum) return { durum: "yetkisiz", kod: 401 };
  return yuklemeyiKaydet(await csvDosyasiniIsle(form.get("dosya")), {
    kullaniciId: oturum.kullaniciId,
    depo: katilimDeposu,
  });
}
