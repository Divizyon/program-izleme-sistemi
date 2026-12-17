import type { NextRequest } from "next/server";

import { arsivIndirmeIstegi } from "@/features/raporlar/arsiv-indirme";
import { arsivDosyasiniOku } from "@/features/raporlar/arsiv-verisi";
import { oturumuOku } from "@/lib/oturum";

// Rapor arşivi · saklanan raporu yeniden indirme (E9-T07). ?bicim=xlsx|pdf.
// Rol sunucuda kontrol edilir; dosya Direktör'ün oturumuyla bucket'tan okunur
// ve değiştirilmeden döner.

const OZEL = { "Cache-Control": "private, no-store" } as const;

export async function GET(
  istek: NextRequest,
  ctx: RouteContext<"/raporlar/arsiv/[id]">,
) {
  const { id } = await ctx.params;
  const sonuc = await arsivIndirmeIstegi({
    oturum: await oturumuOku(),
    id,
    bicim: istek.nextUrl.searchParams.get("bicim"),
    oku: arsivDosyasiniOku,
  });

  if (sonuc.durum !== 200) {
    return new Response(sonuc.mesaj, {
      status: sonuc.durum,
      headers: { ...OZEL, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return new Response(sonuc.baytlar as Uint8Array<ArrayBuffer>, {
    headers: {
      ...OZEL,
      "Content-Type": sonuc.mimeTuru,
      // Dosya adı yalnız a-z, 0-9, "-" ve "." taşır (arsivDosyaAdi).
      "Content-Disposition": `attachment; filename="${sonuc.dosyaAdi}"`,
      "Content-Length": String(sonuc.baytlar.byteLength),
    },
  });
}
