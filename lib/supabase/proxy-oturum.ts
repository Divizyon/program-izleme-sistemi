import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import type { Database } from "@/lib/database.types";
import { clientEnv } from "@/lib/env";

/** Oturum gerektirmeyen sayfalar. */
export const GIRIS_ADRESI = "/giris";

/** Girişten sonra dönülecek adres bu sorgu parametresinde taşınır. */
export const SONRA_PARAMETRESI = "sonra";

/**
 * Oturumu tazeler ve oturumu olmayan sayfa isteğini girişe yönlendirir.
 *
 * Burada yetki kontrolü yapılmaz (AGENTS.md): rol, panel sayfasında ve
 * servisinde sunucuda kontrol edilir. Servis istekleri (sayfa olmayanlar)
 * yönlendirilmez; kendileri 401 döner.
 */
export async function oturumuTazele(istek: NextRequest) {
  let cevap = NextResponse.next({ request: istek });

  const supabase = createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll: () => istek.cookies.getAll(),
        setAll(yeniler) {
          for (const { name, value } of yeniler) {
            istek.cookies.set(name, value);
          }
          cevap = NextResponse.next({ request: istek });
          for (const { name, value, options } of yeniler) {
            cevap.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  // getClaims() oturum jetonunun imzasını yerelde (ES256, JWKS) doğrular;
  // Supabase Auth'a istek atmaz. Süresi dolmak üzere olan oturumu önce
  // tazeler, yeni çerezler setAll ile cevaba yazılır.
  // createServerClient ile bu çağrı arasına kod eklenmemeli.
  const { data } = await supabase.auth.getClaims();
  const user = Boolean(data?.claims.sub);

  const { pathname, search } = istek.nextUrl;
  const girisSayfasi = pathname === GIRIS_ADRESI;

  if (!user && !girisSayfasi && sayfaIstegi(istek)) {
    const hedef = istek.nextUrl.clone();
    hedef.pathname = GIRIS_ADRESI;
    hedef.search = "";
    if (pathname !== "/") {
      hedef.searchParams.set(SONRA_PARAMETRESI, `${pathname}${search}`);
    }
    return yonlendir(hedef, cevap);
  }

  if (user && girisSayfasi) {
    const hedef = istek.nextUrl.clone();
    hedef.pathname = "/";
    hedef.search = "";
    return yonlendir(hedef, cevap);
  }

  return cevap;
}

/** Tarayıcının sayfa gezintisi mi? Servis ve dosya istekleri değil. */
function sayfaIstegi(istek: NextRequest): boolean {
  return (
    istek.method === "GET" &&
    (istek.headers.get("accept") ?? "").includes("text/html")
  );
}

/** Tazelenen oturum çerezlerini yönlendirme cevabına da taşır. */
function yonlendir(hedef: URL, cevap: NextResponse) {
  const yonlendirme = NextResponse.redirect(hedef);
  for (const cerez of cevap.cookies.getAll()) {
    yonlendirme.cookies.set(cerez);
  }
  return yonlendirme;
}
