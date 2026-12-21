import type { NextRequest } from "next/server";

import {
  katilimciDetayiCevabi,
  katilimciDetayinaEris,
} from "@/features/katilimci-detayi/detay";
import { detayVerisiniOku } from "@/features/katilimci-detayi/veri";
import { oturumuOku } from "@/lib/oturum";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";

export async function GET(
  _istek: NextRequest,
  ctx: RouteContext<"/katilim/katilimcilar/[id]/veri">,
) {
  const { id } = await ctx.params;
  const sonuc = await katilimciDetayinaEris({
    oturum: await oturumuOku(),
    katilimciId: id,
    depo: erisimKaydiDeposu,
    veriOku: detayVerisiniOku,
  });
  return katilimciDetayiCevabi(sonuc);
}
