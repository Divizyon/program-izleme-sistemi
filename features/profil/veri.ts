import "server-only";

import { cache } from "react";

import { oturumuOku } from "@/lib/oturum";
import { kabuguOku } from "@/lib/supabase/kabuk";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  AVATAR_BUCKET,
  ROL_ETIKETI,
  veriBaglantilari,
  type VeriBaglantisi,
} from "./profil";

// Profil alanının verisi · 181. Kullanıcının oturumuyla okunur; yetkiyi RLS
// verir ("users: oturum açan okur", "avatars: oturum acan okur"). Rolü
// olmayan ya da oturumu olmayan hesaba profil gösterilmez (kenar menüsüyle
// aynı: giriş ekranı, 403). Kişiye özel veri; layout her istekte çizilir,
// paylaşılan önbelleğe girmez.

/** İmzalı adresin ömrü: bir saat (oturum jetonuyla aynı). */
const IMZA_SURESI_SN = 60 * 60;

export interface Profil {
  ad: string;
  soyad: string;
  eposta: string;
  rolEtiketi: string;
  /** İmzalı adres; fotoğraf yoksa ya da adres alınamazsa null (baş harfler). */
  fotografAdresi: string | null;
  /** Ayarlar modalının Veri bölümü (195); rolün görebildiği ekranlar. */
  veriBaglantilari: VeriBaglantisi[];
}

export const profiliOku = cache(async (): Promise<Profil | null> => {
  const oturum = await oturumuOku();
  if (!oturum?.rol) return null;

  const supabase = await sunucuIstemcisi();
  const kabuk = await kabuguOku();
  const { data, error } = kabuk
    ? { data: kabuk.profil, error: null }
    : await supabase
        .schema("ortak")
        .from("users")
        .select("name, surname, email, avatar_url")
        .eq("id", oturum.kullaniciId)
        .maybeSingle();
  if (error || !data) {
    if (error) console.error("[profil] Profil okunamadı", { kod: error.code });
    return null;
  }

  let fotografAdresi: string | null = null;
  if (data.avatar_url) {
    const imza = await supabase.storage
      .from(AVATAR_BUCKET)
      .createSignedUrl(data.avatar_url, IMZA_SURESI_SN);
    // Adres alınamazsa baş harfler gösterilir; profil yine çizilir.
    fotografAdresi = imza.data?.signedUrl ?? null;
  }

  return {
    ad: data.name,
    soyad: data.surname,
    eposta: data.email,
    rolEtiketi: ROL_ETIKETI[oturum.rol],
    fotografAdresi,
    veriBaglantilari: veriBaglantilari(oturum.rol),
  };
});
