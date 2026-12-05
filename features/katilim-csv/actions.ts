"use server";

import { oturumuOku } from "@/lib/oturum";

import { csvYuklemeErisimi } from "./erisim";
import { csvDosyasiniIsle, type YuklemeSonucu } from "./yukleme";

/**
 * Yükleme formunun Server Action'ı. Önce rol kontrolü (ekran açık olsa bile
 * istek doğrudan gönderilebilir), sonra dosya Zod ile kontrol edilip işlenir.
 */
export async function csvYukle(
  _onceki: YuklemeSonucu | null,
  form: FormData,
): Promise<YuklemeSonucu> {
  const erisim = csvYuklemeErisimi(await oturumuOku());
  if (erisim !== 200) {
    return { durum: "yetkisiz", kod: erisim === 401 ? 401 : 403 };
  }
  return csvDosyasiniIsle(form.get("dosya"));
}
