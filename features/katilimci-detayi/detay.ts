import type { ErisimKaydiDeposu } from "./erisim-kaydi";
import { katilimciDetayiErisimi, type Oturum } from "./erisim";

// Katılımcı detayına erişim (T-23.2). Ekran ve servis aynı akıştan geçer:
// önce rol kontrolü, sonra erişim kaydı, en son veri.

export interface KatilimciDetayi {
  katilimciId: string;
}

export type DetayErisimSonucu =
  | { durum: 200; detay: KatilimciDetayi }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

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
  if (sonuc.durum !== 200) {
    return new Response(null, { status: sonuc.durum });
  }
  return Response.json(sonuc.detay, {
    // Cevap kişiye özel; paylaşılan önbelleğe girmez.
    headers: { "Cache-Control": "private, no-store" },
  });
}
