import { kimlik } from "@/lib/dogrulama";
import type { ErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import type { Oturum } from "@/lib/yetki";

import { katilimciDetayiErisimi } from "./erisim";
import type { DetayVerisi } from "./etkinlikler";

// Katılımcı detayına erişim (T-23.2). Detay Direktörlüğe açık (PO kararı,
// 5 Aralık 2026); her erişim kayda geçer. Ekran ve servis aynı akıştan geçer:
// önce rol kontrolü, sonra kimlik biçimi, sonra erişim kaydı, en son veri.
// Rol kontrolü önce yapılır; yetkisi olmayan, kimliğin geçerli olup
// olmadığını öğrenemez. Veri (etkinlik bazlı katılım, T-22.1) erişim
// kaydı yazıldıktan sonra okunur.

export interface KatilimciDetayi {
  katilimciId: string;
  /** Etkinlik bazlı katılım detayı (T-22.1). */
  veri: DetayVerisi;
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
  katilimciId: string;
  depo: ErisimKaydiDeposu;
  /** Katılımcının verisi (veri.ts · detayVerisiniOku); testte sahtesi verilir. */
  veriOku: (katilimciId: string) => Promise<DetayVerisi>;
  simdi?: () => Date;
}

export async function katilimciDetayinaEris({
  oturum,
  katilimciId,
  depo,
  veriOku,
  simdi = () => new Date(),
}: DetayErisimGirdisi): Promise<DetayErisimSonucu> {
  const erisim = katilimciDetayiErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };
  // Katılımcı kimliği UUID'dir (ortak.users.id).
  if (!kimlik().safeParse(katilimciId).success) return { durum: 404 };
  // Erişim kaydı okumayla aynı anda yazılır (Performans 7); veri ancak
  // ikisi de bitince ve kayıt yazıldıysa gösterilir. Kayıt yazılamadıysa
  // okuma sonucu atılır, okuma hatası da gizlenir: 503.
  const kayitSozu = depo
    .ekle({
      kullaniciId: oturum.kullaniciId,
      katilimciId,
      ekran: "katilimci_detayi",
      zaman: simdi(),
    })
    .then(
      () => true,
      () => false,
    );
  const veriSozu = veriOku(katilimciId).then(
    (deger) => ({ tamam: true as const, deger }),
    (hata: unknown) => ({ tamam: false as const, hata }),
  );
  const [kayitYazildi, okuma] = await Promise.all([kayitSozu, veriSozu]);
  if (!kayitYazildi) return { durum: 503 };
  if (!okuma.tamam) throw okuma.hata;
  const veri = okuma.deger;
  // Katılımcı yoksa ya da programda üyeliği yoksa ekran ve servis 404 der.
  if (veri.durum === "bulunamadi") return { durum: 404 };
  return { durum: 200, detay: { katilimciId, veri } };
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
