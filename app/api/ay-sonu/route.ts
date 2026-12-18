import { timingSafeEqual } from "node:crypto";

import { aySonuKaydiniYap } from "@/features/direktorluk-ozeti/depo";
import { getServerEnv } from "@/lib/env";

// Ay sonu kaydı (E8-T09). Vercel Cron her gün iki kez çağırır: iki ayrı günlük kayıt, 20:00–20:59 UTC (23:00–23:59 TR) içinde
// (vercel.json); yazma yalnız ayın son günü olur. İstek CRON_SECRET'la
// doğrulanır: oturum yoktur, okumalar service_role iledir.

function anahtarDogru(baslik: string | null, anahtar: string): boolean {
  const beklenen = Buffer.from(`Bearer ${anahtar}`);
  const gelen = Buffer.from(baslik ?? "");
  return gelen.length === beklenen.length && timingSafeEqual(gelen, beklenen);
}

export async function GET(istek: Request): Promise<Response> {
  const { CRON_SECRET } = getServerEnv();
  if (
    !CRON_SECRET ||
    !anahtarDogru(istek.headers.get("authorization"), CRON_SECRET)
  ) {
    return Response.json({ hata: "Yetkisiz" }, { status: 401 });
  }
  try {
    const sonuc = await aySonuKaydiniYap(new Date());
    return Response.json(sonuc);
  } catch (hata) {
    console.error("[ay-sonu] Kayıt yapılamadı", {
      mesaj: hata instanceof Error ? hata.message : String(hata),
    });
    return Response.json({ hata: "Kayıt yapılamadı" }, { status: 500 });
  }
}
