import "server-only";

import type { RaporSecimi } from "./dosya";
import { aylikGostergeleriOku } from "./gosterge-verisi";
import { seciliGostergeler, type IcerikVerisi } from "./icerik";
import { sprintOzetiVerisiniOku } from "./sprint-verisi";

// Rapor dosyasının değerleri (E9-T06 ön şartı): Raporlar ekranının
// okuyucularıyla, kullanıcının oturumuyla okunur (E9-T02 göstergeler, E9-T04
// sprint özeti). Rol kontrolü çağıranda (dosya-istegi.ts), okumadan önce.

export async function raporIcerikVerisiniOku(
  secim: RaporSecimi,
): Promise<IcerikVerisi> {
  if (secim.tur === "aylik") {
    // Bilinmeyen kod içeriği kurarken reddedilir; burada yalnız bilinenler okunur.
    const tanimlar = seciliGostergeler(secim.gostergeler) ?? [];
    return {
      tur: "aylik",
      okumalar: await aylikGostergeleriOku(secim.ay, tanimlar),
    };
  }
  return { tur: "sprint", veri: await sprintOzetiVerisiniOku(secim.sprint) };
}
