import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import type { Database } from "@/lib/database.types";
import { clientEnv } from "@/lib/env";
import { sureliFetch } from "@/lib/supabase/sureli-fetch";

/**
 * Sunucu bileşenleri, Server Action'lar ve Route Handler'lar için Supabase
 * istemcisi. Kullanıcının oturumuyla çalışır; yetkiyi RLS verir.
 *
 * Çerezleri okuduğu için istek anında çalışır; sayfada <Suspense> içinde
 * kullanılmalı (cacheComponents).
 */
export async function sunucuIstemcisi() {
  const cerezler = await cookies();
  return createServerClient<Database>(
    clientEnv.NEXT_PUBLIC_SUPABASE_URL,
    clientEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      global: { fetch: sureliFetch },
      cookies: {
        getAll: () => cerezler.getAll(),
        setAll(yeniler) {
          try {
            for (const { name, value, options } of yeniler) {
              cerezler.set(name, value, options);
            }
          } catch {
            // Sunucu bileşeninde çerez yazılamaz; oturumu proxy.ts tazeler.
          }
        },
      },
    },
  );
}
