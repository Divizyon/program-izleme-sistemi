"use server";

import { randomUUID } from "node:crypto";

import { refresh } from "next/cache";
import { z } from "zod";

import { oturumuOku } from "@/lib/oturum";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  adSoyadSemasi,
  AVATAR_BUCKET,
  FOTOGRAF_GECERSIZ,
  fotografHatasi,
  fotografYolu,
  kendiFotografYoluMu,
  parolaSemasi,
} from "./profil";

// Profil değişiklikleri · 181. Hepsi kullanıcının oturumuyla yapılır; yetkiyi
// RLS ve divizyon-veri'deki kurallar verir: kişi yalnız kendi satırının
// name / surname / avatar_url kolonlarını değiştirebilir, fotoğrafı yalnız
// kendi klasörüne yükleyip silebilir; pasif hesap fotoğraf değiştiremez
// (20261205094016_ortak_sema, 20261215100000_ortak_profil_resmi). E-posta ve
// rol buradan değişmez (AC-7). Başarıda sayfa yenilenir: sağ üstteki profil
// alanı yeni değeri hemen gösterir (AC-6).

export type ProfilSonucu = { tamam: true } | { hata: string };

const KAYDEDILEMEDI = "Bilgiler kaydedilemedi. Lütfen tekrar deneyin.";
const YUKLENEMEDI = "Fotoğraf yüklenemedi. Lütfen tekrar deneyin.";
const KALDIRILAMADI = "Fotoğraf kaldırılamadı. Lütfen tekrar deneyin.";
const PAROLA_DEGISMEDI = "Parola değiştirilemedi. Lütfen tekrar deneyin.";
const OTURUM_YOK = "Oturumunuz kapanmış. Lütfen yeniden giriş yapın.";

async function kullaniciId(): Promise<string | null> {
  const oturum = await oturumuOku();
  return oturum?.rol ? oturum.kullaniciId : null;
}

/** Ad ve soyadı kaydeder. Ad boş olamaz. */
export async function adSoyadKaydet(girdi: {
  ad: string;
  soyad: string;
}): Promise<ProfilSonucu> {
  const dogrulama = adSoyadSemasi.safeParse(girdi);
  if (!dogrulama.success) {
    return { hata: dogrulama.error.issues[0]?.message ?? KAYDEDILEMEDI };
  }
  const id = await kullaniciId();
  if (!id) return { hata: OTURUM_YOK };

  const supabase = await sunucuIstemcisi();
  const { data, error } = await supabase
    .schema("ortak")
    .from("users")
    .update({ name: dogrulama.data.ad, surname: dogrulama.data.soyad })
    .eq("id", id)
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[profil] Ad kaydedilemedi", { kod: error.code });
    return { hata: KAYDEDILEMEDI };
  }
  refresh();
  return { tamam: true };
}

/**
 * Parolayı değiştirir. Önce mevcut parola doğrulanır; açık bırakılmış bir
 * oturumdan parola değiştirilemez. Parola hiçbir yere yazılmaz.
 */
export async function parolaDegistir(girdi: {
  mevcut: string;
  yeni: string;
  tekrar: string;
}): Promise<ProfilSonucu> {
  const dogrulama = parolaSemasi.safeParse(girdi);
  if (!dogrulama.success) {
    return { hata: dogrulama.error.issues[0]?.message ?? PAROLA_DEGISMEDI };
  }
  if (!(await kullaniciId())) return { hata: OTURUM_YOK };

  const supabase = await sunucuIstemcisi();
  const { data } = await supabase.auth.getUser();
  if (!data.user?.email) return { hata: OTURUM_YOK };
  const giris = await supabase.auth.signInWithPassword({
    email: data.user.email,
    password: dogrulama.data.mevcut,
  });
  if (giris.error) {
    return {
      hata:
        giris.error.code === "invalid_credentials"
          ? "Mevcut parola hatalı."
          : PAROLA_DEGISMEDI,
    };
  }
  const { error } = await supabase.auth.updateUser({
    password: dogrulama.data.yeni,
  });
  if (error) {
    console.error("[profil] Parola değiştirilemedi", { kod: error.code });
    return {
      hata:
        error.code === "weak_password"
          ? "Yeni parola yeterince güçlü değil."
          : PAROLA_DEGISMEDI,
    };
  }
  return { tamam: true };
}

const fotografSemasi = z.instanceof(File, { message: FOTOGRAF_GECERSIZ });

/**
 * Yeni fotoğrafı yükler, ortak.users.avatar_url'i ona çevirir, sonra eskisini
 * siler. Yükleme ya da kayıt başarısız olursa eski fotoğraf yerinde kalır.
 * İstemci fotoğrafı yüklemeden önce küçültüp JPEG'e çevirir
 * (fotograf-hazirla.ts); burada yine de tür, içerik ve boyut denetlenir.
 */
export async function fotografYukle(form: FormData): Promise<ProfilSonucu> {
  const dosya = fotografSemasi.safeParse(form.get("fotograf"));
  if (!dosya.success) return { hata: FOTOGRAF_GECERSIZ };
  const baytlar = new Uint8Array(await dosya.data.arrayBuffer());
  const hata = fotografHatasi(dosya.data.type, baytlar.length, baytlar);
  if (hata) return { hata };

  const id = await kullaniciId();
  if (!id) return { hata: OTURUM_YOK };

  const supabase = await sunucuIstemcisi();
  const depo = supabase.storage.from(AVATAR_BUCKET);

  const eski = await supabase
    .schema("ortak")
    .from("users")
    .select("avatar_url")
    .eq("id", id)
    .maybeSingle();
  if (eski.error || !eski.data) return { hata: YUKLENEMEDI };

  const yol = fotografYolu(id, randomUUID());
  const yukleme = await depo.upload(yol, baytlar, {
    contentType: "image/jpeg",
    upsert: false,
  });
  if (yukleme.error) {
    console.error("[profil] Fotoğraf yüklenemedi", {
      mesaj: yukleme.error.message,
    });
    return { hata: YUKLENEMEDI };
  }

  const kayit = await supabase
    .schema("ortak")
    .from("users")
    .update({ avatar_url: yol })
    .eq("id", id)
    .select("id");
  if (kayit.error || !kayit.data?.length) {
    // Kayıt olmadıysa yeni dosya boşta kalmasın; eski fotoğraf yerinde.
    await depo.remove([yol]);
    if (kayit.error) {
      console.error("[profil] Fotoğraf kaydedilemedi", {
        kod: kayit.error.code,
      });
    }
    return { hata: YUKLENEMEDI };
  }

  const eskiYol = eski.data.avatar_url;
  if (eskiYol && kendiFotografYoluMu(id, eskiYol)) {
    // Silinemezse yeni fotoğraf yine geçerli; klasörde en çok 3 dosya durur.
    await depo.remove([eskiYol]);
  }
  refresh();
  return { tamam: true };
}

/** Fotoğrafı kaldırır: avatar_url boşalır, dosya silinir; baş harfler görünür. */
export async function fotografKaldir(): Promise<ProfilSonucu> {
  const id = await kullaniciId();
  if (!id) return { hata: OTURUM_YOK };

  const supabase = await sunucuIstemcisi();
  const eski = await supabase
    .schema("ortak")
    .from("users")
    .select("avatar_url")
    .eq("id", id)
    .maybeSingle();
  if (eski.error || !eski.data) return { hata: KALDIRILAMADI };

  const kayit = await supabase
    .schema("ortak")
    .from("users")
    .update({ avatar_url: null })
    .eq("id", id)
    .select("id");
  if (kayit.error || !kayit.data?.length) {
    if (kayit.error) {
      console.error("[profil] Fotoğraf kaldırılamadı", {
        kod: kayit.error.code,
      });
    }
    return { hata: KALDIRILAMADI };
  }

  const eskiYol = eski.data.avatar_url;
  if (eskiYol && kendiFotografYoluMu(id, eskiYol)) {
    await supabase.storage.from(AVATAR_BUCKET).remove([eskiYol]);
  }
  refresh();
  return { tamam: true };
}
