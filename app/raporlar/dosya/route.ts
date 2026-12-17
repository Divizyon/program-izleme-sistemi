import type { NextRequest } from "next/server";

import {
  ISTEK_GECERSIZ,
  raporDosyasiIstegi,
} from "@/features/raporlar/dosya-istegi";
import { raporuArsivle } from "@/features/raporlar/depo";
import { raporIcerikVerisiniOku } from "@/features/raporlar/icerik-oku";
import { raporDosyasiVerisiniOku } from "@/features/raporlar/veri";
import { kullaniciAdiniOku } from "@/lib/kullanici-adi-oku";
import { oturumuOku } from "@/lib/oturum";
import { raporDosyasiUret } from "@/lib/rapor-dosyasi-uret";

// Raporlar · rapor dosyası (Excel ya da PDF) · E9-T05. Her istek tek dosya
// indirir ve raporu iki biçimde arşivler (E9-T06); dosya sunucuda (Node)
// kodla yazılır. Rol sunucuda kontrol edilir.
// Hata cevabı { mesaj } taşır; ekran mesajı gösterir.

const OZEL = { "Cache-Control": "private, no-store" } as const;

export async function POST(istek: NextRequest) {
  // Gövde yalnız JSON; başka içerik türü (ör. form gönderimi) kabul edilmez.
  if (!istek.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json(
      { mesaj: ISTEK_GECERSIZ },
      {
        status: 415,
        headers: OZEL,
      },
    );
  }
  const govde: unknown = await istek.json().catch(() => null);

  const sonuc = await raporDosyasiIstegi({
    oturum: await oturumuOku(),
    govde,
    simdi: new Date(),
    direktorAdiniOku: kullaniciAdiniOku,
    sunucuVerisiniOku: raporDosyasiVerisiniOku,
    icerikVerisiniOku: raporIcerikVerisiniOku,
    uret: raporDosyasiUret,
    arsivle: raporuArsivle,
    hataKaydet: (neden, hata) => {
      console.error(`[raporlar] ${neden}`, {
        hata: hata instanceof Error ? hata.message : hata,
      });
    },
  });

  if (sonuc.durum !== 200) {
    return Response.json(
      { mesaj: sonuc.mesaj },
      { status: sonuc.durum, headers: OZEL },
    );
  }
  const { dosya } = sonuc;
  return new Response(dosya.baytlar as Uint8Array<ArrayBuffer>, {
    headers: {
      ...OZEL,
      "Content-Type": dosya.mimeTuru,
      // Dosya adı yalnız a-z, 0-9, "-" ve "." taşır (dosyaAdiParcasi).
      "Content-Disposition": `attachment; filename="${dosya.dosyaAdi}"`,
      "Content-Length": String(dosya.baytlar.byteLength),
    },
  });
}
