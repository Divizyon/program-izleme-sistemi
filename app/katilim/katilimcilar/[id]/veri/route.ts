import type { NextRequest } from "next/server";

import {
  katilimciDetayiCevabi,
  katilimciDetayinaEris,
} from "@/features/katilimci-detayi/detay";
import { erisimKaydiDeposu } from "@/features/katilimci-detayi/erisim-kaydi";
import { oturumuOku } from "@/features/katilimci-detayi/erisim";

export async function GET(
  _istek: NextRequest,
  ctx: RouteContext<"/katilim/katilimcilar/[id]/veri">,
) {
  const { id } = await ctx.params;
  const sonuc = await katilimciDetayinaEris({
    oturum: await oturumuOku(),
    // Oturum altyapısı gelince getUser() ile bulunan kullanıcı.
    kullaniciId: null,
    katilimciId: id,
    depo: erisimKaydiDeposu,
  });
  return katilimciDetayiCevabi(sonuc);
}
