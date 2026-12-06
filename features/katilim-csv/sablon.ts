import { csvSablonu } from "@/lib/csv";

import type { Oturum } from "@/lib/yetki";

import { csvYuklemeErisimi } from "./erisim";
import { katilimCsvSemasi } from "./sema";

export const SABLON_DOSYA_ADI = "katilim-sablonu.csv";

/**
 * Şablon indirme isteğinin cevabı. Şablon yalnızca başlık satırıdır; yine de
 * yükleme ekranıyla aynı rol kontrolünden geçer.
 */
export function sablonCevabi(oturum: Oturum): Response {
  const erisim = csvYuklemeErisimi(oturum);
  if (erisim !== 200) {
    return new Response(null, { status: erisim === 401 ? 401 : 403 });
  }
  return new Response(csvSablonu(katilimCsvSemasi), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${SABLON_DOSYA_ADI}"`,
      // Cevap oturuma bağlı; paylaşılan önbelleğe girmez.
      "Cache-Control": "private, no-store",
    },
  });
}
