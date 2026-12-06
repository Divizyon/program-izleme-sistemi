import "server-only";

import { connection } from "next/server";

import { izlemeRolunuSec, type Oturum } from "@/lib/yetki";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/**
 * Oturumdaki kullanıcı ve izleme rolü (T-0.3).
 *
 * Kullanıcı getUser() ile bulunur: oturum Supabase Auth'a sorularak
 * doğrulanır (getSession() kullanılmaz). Rol, kullanıcının oturumuyla
 * ortak.user_roles'tan okunur; RLS kullanıcıya yalnızca kendi rollerini
 * döndürür. Rol okunamazsa rol yok sayılır: yetki şüphede kapalı kalır.
 *
 * Çerez okuduğu için sayfada <Suspense> içinde çağrılır.
 */
export async function oturumuOku(): Promise<Oturum> {
  // Oturum her istekte yeniden okunur; Supabase istemcisinin kullandığı
  // saat (Date.now) önceden çizilen kabuğa girmesin.
  await connection();
  const supabase = await sunucuIstemcisi();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .schema("ortak")
    .from("user_roles")
    .select("expires_at, roles!inner(app_id, key)")
    .eq("user_id", user.id)
    .eq("roles.app_id", "izleme");

  if (error || !data) return { kullaniciId: user.id, rol: null };

  const rol = izlemeRolunuSec(
    data.map((satir) => ({
      anahtar: satir.roles.key,
      bitis: satir.expires_at,
    })),
    new Date(),
  );
  return { kullaniciId: user.id, rol };
}
