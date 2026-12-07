import type { TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  EKRANLAR,
  erisimDurumu,
  type ErisimDurumu,
  type Oturum,
} from "@/lib/yetki";

import {
  ekipSecenekleri,
  katilimciListesi,
  seciliEkip,
  type ListeGirdisi,
  type ListeSatiri,
} from "./liste";

// Katılımcı devam listesi kişiye ait veri gösterir. Tek rol Direktörlük
// (`direktor`, PO kararı 5 Aralık); o açar, rolü olmayan hesap 403 alır.
// Kural lib/yetki.ts'te; burada yazılmaz. Oturum lib/oturum.ts'teki
// oturumuOku() ile okunur.

export function katilimciListesiErisimi(oturum: Oturum): ErisimDurumu {
  return erisimDurumu(oturum, EKRANLAR.katilimci_listesi.adres);
}

export type ListeErisimSonucu =
  | {
      durum: 200;
      /** Veri okunamadıysa (kaynak henüz bağlı değil) false. */
      veriVar: boolean;
      secenekler: string[];
      secili: string | null;
      satirlar: ListeSatiri[];
    }
  /** 401 oturum yok · 403 rol yetmiyor · 503 erişim kaydı yazılamadı */
  | { durum: 401 | 403 | 503 };

export interface ListeErisimGirdisi {
  oturum: Oturum;
  /** Adresteki ?ekip= değeri. */
  ekip: string | string[] | undefined;
  veriOku: () => Promise<ListeGirdisi | null>;
  depo: TopluErisimKaydiDeposu;
  simdi?: () => Date;
}

/**
 * Listeye erişim (T-21.1). Sıra: rol kontrolü, veri, erişim kaydı, gösterim.
 *
 * Kişisel veriye her erişim kayda geçer (PO kararı, 5 Aralık 2026): listede
 * görünen her katılımcı için bir satır yazılır (ekran `katilimci_listesi`).
 * Satırların hepsi tek istekle yazılır (ya hepsi ya hiçbiri). Kayıt
 * yazılamazsa liste gösterilmez (503); katılımcı detayıyla aynı kural.
 * Rolü olmayan veri okumaz, kayıt da yazılmaz.
 */
export async function katilimciListesineEris({
  oturum,
  ekip,
  veriOku,
  depo,
  simdi = () => new Date(),
}: ListeErisimGirdisi): Promise<ListeErisimSonucu> {
  const erisim = katilimciListesiErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  const veri = await veriOku();
  const secenekler = veri ? ekipSecenekleri(veri.katilimcilar) : [];
  const secili = seciliEkip(ekip, secenekler);
  const satirlar = veri ? katilimciListesi(veri, secili) : [];

  if (satirlar.length > 0) {
    const zaman = simdi();
    try {
      await depo.ekleHepsi(
        satirlar.map((s) => ({
          kullaniciId: oturum.kullaniciId,
          katilimciId: s.id,
          ekran: "katilimci_listesi" as const,
          zaman,
        })),
      );
    } catch {
      return { durum: 503 };
    }
  }

  return { durum: 200, veriVar: veri !== null, secenekler, secili, satirlar };
}
