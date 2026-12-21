import type { NextRequest } from "next/server";

import { oturumuTazele } from "@/lib/supabase/proxy-oturum";

// Next 16'da middleware'in adı proxy. Yalnızca oturumu tazeler ve oturumu
// olmayan sayfa isteğini girişe yönlendirir; yetki kontrolü burada yapılmaz.
export async function proxy(istek: NextRequest) {
  return oturumuTazele(istek);
}

export const config = {
  matcher: [
    // Statik dosyalar ve görseller hariç her istek.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
