import "server-only";

import { cache } from "react";
import { connection } from "next/server";

import { izlemeRolunuSec, type Oturum } from "@/lib/yetki";
import { kabuguOku } from "@/lib/supabase/kabuk";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/**
 * Oturumdaki kullanıcı ve izleme rolü (T-0.3, T-0.14).
 *
 * Kullanıcı getClaims() ile bulunur: oturum jetonunun imzası yerelde
 * (ES256, JWKS) doğrulanır, Supabase Auth'a istek atılmaz (getSession()
 * kullanılmaz). Kapatılan bir oturum jeton süresi dolana kadar (en çok
 * 1 saat) geçerli kalır; PO kararı, 13 Aralık. Rol, kullanıcının
 * oturumuyla her istekte okunur (kabuk ya da ortak.user_roles); RLS kullanıcıya
 * yalnızca kendi rollerini döndürür, rol kaldırılınca erişim hemen kapanır.
 * Rol okunamazsa rol yok sayılır: yetki şüphede kapalı kalır.
 *
 * cache(): aynı istekte birden çok bileşen çağırsa da bir kez çalışır.
 * Çerez okuduğu için sayfada <Suspense> içinde çağrılır.
 */
export const oturumuOku = cache(async (): Promise<Oturum> => {
  // Oturum her istekte yeniden okunur; Supabase istemcisinin kullandığı
  // saat (Date.now) önceden çizilen kabuğa girmesin.
  await connection();
  const supabase = await sunucuIstemcisi();
  const { data: dogrulama } = await supabase.auth.getClaims();
  const kullaniciId = dogrulama?.claims.sub;
  if (!kullaniciId) return null;

  // Roller tek kabuk okumasıyla gelir; fonksiyon henüz yoksa eski okuma.
  let kabuk;
  try {
    kabuk = await kabuguOku();
  } catch (hata) {
    console.error("[oturum] rol okunamadı, ekran 403 verir:", hata);
    return { kullaniciId, rol: null };
  }
  if (kabuk !== undefined) {
    const rol = izlemeRolunuSec(
      (kabuk?.roller ?? []).map((r) => ({
        anahtar: r.key,
        bitis: r.expires_at,
      })),
      new Date(),
    );
    return { kullaniciId, rol };
  }

  const { data, error } = await supabase
    .schema("ortak")
    .from("user_roles")
    .select("expires_at, roles!inner(app_id, key)")
    .eq("user_id", kullaniciId)
    .eq("roles.app_id", "izleme");

  if (error || !data) return { kullaniciId, rol: null };

  const rol = izlemeRolunuSec(
    data.map((satir) => ({
      anahtar: satir.roles.key,
      bitis: satir.expires_at,
    })),
    new Date(),
  );
  return { kullaniciId, rol };
});
