import { kimlik } from "@/lib/dogrulama";

import type { ErisimKaydiDeposu } from "./erisim-kaydi";
import { katilimciDetayiErisimi, type Oturum } from "./erisim";

// Katılımcı detayına erişim (T-23.2). Detay Direktörlüğe açık (PO kararı,
// 5 Aralık 2026); her erişim kayda geçer. Ekran ve servis aynı akıştan geçer:
// önce rol kontrolü, sonra kimlik biçimi, sonra erişim kaydı, en son veri.
// Rol kontrolü önce yapılır; yetkisi olmayan, kimliğin geçerli olup
// olmadığını öğrenemez.

export interface KatilimciDetayi {
  katilimciId: string;
}

export type DetayErisimSonucu =
  | { durum: 200; detay: KatilimciDetayi }
  /**
   * 401 oturum yok · 403 rol yetmiyor · 404 kimlik UUID değil ·
   * 503 erişim kaydı yazılamadı
   */
  | { durum: 401 | 403 | 404 | 503 };

export interface DetayErisimGirdisi {
  oturum: Oturum;
  /** Kaydı yazılacak kullanıcı; oturum altyapısıyla birlikte gelecek. */
  kullaniciId: string | null;
  katilimciId: string;
  depo: ErisimKaydiDeposu;
  simdi?: () => Date;
}

export async function katilimciDetayinaEris({
  oturum,
  kullaniciId,
  katilimciId,
  depo,
  simdi = () => new Date(),
}: DetayErisimGirdisi): Promise<DetayErisimSonucu> {
  const erisim = katilimciDetayiErisimi(oturum);
  if (erisim === 401) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };
  // Katılımcı kimliği UUID'dir (bkz. features/katilim-csv/sema.ts).
  if (!kimlik().safeParse(katilimciId).success) return { durum: 404 };
  // Kimin baktığı bilinmeden bireysel veri gösterilmez.
  if (kullaniciId === null) return { durum: 401 };

  try {
    await depo.ekle({
      kullaniciId,
      katilimciId,
      ekran: "katilimci_detayi",
      zaman: simdi(),
    });
  } catch {
    // Kayıt yazılamadıysa veri de gösterilmez.
    return { durum: 503 };
  }

  return { durum: 200, detay: { katilimciId } };
}

/** Servisin cevabı. Hata durumunda gövde boş döner. */
export function katilimciDetayiCevabi(sonuc: DetayErisimSonucu): Response {
  if (sonuc.durum === 503) {
    // Kayıt yazılamadı; hata cevabı da önbelleğe girmez.
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (sonuc.durum !== 200) {
    return new Response(null, { status: sonuc.durum });
  }
  return Response.json(sonuc.detay, {
    // Cevap kişiye özel; paylaşılan önbelleğe girmez.
    headers: { "Cache-Control": "private, no-store" },
  });
}
