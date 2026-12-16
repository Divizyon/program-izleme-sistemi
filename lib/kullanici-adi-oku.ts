import "server-only";

import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Oturumdaki kullanıcının adı · E9-T05 (raporu alan Direktör). Ad
// ortak.users'ta (name + surname); kimlik oturumdaki kullanıcının id'si
// (Selçuk, 17 Aralık; E7-T07 karar notu da adı aynı yerden okur). Kullanıcının
// oturumuyla okunur; yetkiyi RLS verir. Okunamazsa null: çağıran dosyayı
// üretmez (üst bilgide raporu alan zorunlu). Satır var ama ad boşsa
// ADI_GIRILMEMIS döner (360 ekranıyla aynı metin); yoksa adı girilmemiş
// Direktör hiç rapor alamazdı.

export const ADI_GIRILMEMIS = "Adı girilmemiş kişi";

/** "Ad Soyad" ya da null. */
export function adSoyad(satir: {
  name: string | null;
  surname: string | null;
}): string | null {
  const ad = [satir.name, satir.surname]
    .map((p) => (p ?? "").trim())
    .filter(Boolean)
    .join(" ");
  return ad || null;
}

export async function kullaniciAdiniOku(
  kullaniciId: string,
): Promise<string | null> {
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("ortak")
    .from("users")
    .select("name, surname")
    .eq("id", kullaniciId)
    .maybeSingle();
  if (error || !data) return null;
  return adSoyad(data) ?? ADI_GIRILMEMIS;
}
