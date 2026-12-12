import type { NextRequest } from "next/server";

import { adListesiniAc } from "@/features/etkinlikler/ad-listeleri-erisim";
import { adListeleriVerisiniOku } from "@/features/etkinlikler/ad-listeleri-veri";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

// Etkinlik detayındaki ad listeleri · E10-T04. Her istek bir liste açılışıdır:
// rol kontrol edilir, veri okunur, erişim kaydı yazılır, sonra adlar döner.
// Hata cevaplarının gövdesi boştur; kod ekranda nedeni belirler.

export async function GET(
  _istek: NextRequest,
  ctx: RouteContext<"/etkinlikler/[id]/ad-listeleri">,
) {
  const { id } = await ctx.params;
  // Etkinlik kimliği ortak.events.id (pozitif tam sayı).
  if (!/^[1-9]\d*$/.test(id)) return new Response(null, { status: 404 });

  const sonuc = await adListesiniAc({
    oturum: await oturumuOku(),
    etkinlikId: id,
    veriOku: () => adListeleriVerisiniOku(id),
    depo: erisimKaydiDeposu,
  });

  if (sonuc.durum !== 200) {
    return new Response(null, {
      status: sonuc.durum,
      // Hata cevabı da önbelleğe girmez.
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (sonuc.veri.durum === "etkinlik_yok") {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  return Response.json(sonuc.veri.listeler, {
    // Cevap kişiye özel; paylaşılan önbelleğe girmez.
    headers: { "Cache-Control": "private, no-store" },
  });
}
