import { z } from "zod";

import type { ErisimKaydi } from "@/lib/erisim-kaydi";
import { kimlik } from "@/lib/dogrulama";
import {
  acikUcluCevaplar,
  type AcikUcluCevap,
} from "@/lib/envanter-ilerlemesi";
import {
  EKRANLAR,
  erisimDurumu,
  kisiselVeriyiGorebilir,
  type Oturum,
} from "@/lib/yetki";

import type { Izinler } from "@/lib/degerlendirme-360/okuma";

// Envanterin açık uçlu ve puanlanmayan soruları · E5-T11 (PO, 17 Aralık).
// Cevap metni kişisel veridir: yalnız katılımcı düzeyinde, "Açık uçlu soruları
// göster"e basılınca okunur; sayfayla birlikte istemciye gitmez. Her basış
// erişim kaydına yazılır; kayıt yazılamazsa cevap gösterilmez (Kural 5).
// Sıra: oturum ve rol → kişi düzeyi izni → girdi → erişim kaydı → okuma.

const girdiSemasi = z.object({
  kisiId: kimlik(),
  iterasyonId: z.coerce.number().int().positive(),
});

export type AcikUcluSonucu =
  | { durum: 200; cevaplar: AcikUcluCevap[] }
  | { durum: 400 | 401 | 403 | 502 | 503 };

export interface AcikUcluBagimliliklari {
  oturum: Oturum;
  kisiId: unknown;
  iterasyonId: unknown;
  izinler(): Promise<Izinler>;
  erisimKaydiEkle(kayit: ErisimKaydi): Promise<void>;
  /** pizle_360_envanter_cevap_degisimi_v1 satırları (service_role). */
  oku(kisiId: string, iterasyonId: number): Promise<unknown[]>;
  simdi?(): Date;
}

export async function acikUcluCevaplariGetir(
  b: AcikUcluBagimliliklari,
): Promise<AcikUcluSonucu> {
  const erisim = erisimDurumu(b.oturum, EKRANLAR.degerlendirme_360.adres);
  if (erisim === 401 || b.oturum === null) return { durum: 401 };
  if (erisim !== 200 || !kisiselVeriyiGorebilir(b.oturum.rol))
    return { durum: 403 };
  try {
    if (!(await b.izinler()).kisiOkur) return { durum: 403 };
  } catch {
    return { durum: 403 };
  }

  const girdi = girdiSemasi.safeParse({
    kisiId: b.kisiId,
    iterasyonId: b.iterasyonId,
  });
  if (!girdi.success) return { durum: 400 };
  const { kisiId, iterasyonId } = girdi.data;

  try {
    await b.erisimKaydiEkle({
      kullaniciId: b.oturum.kullaniciId,
      katilimciId: kisiId,
      ekran: "degerlendirme_360",
      zaman: (b.simdi ?? (() => new Date()))(),
    });
  } catch {
    return { durum: 503 };
  }

  try {
    const satirlar = await b.oku(kisiId, iterasyonId);
    return {
      durum: 200,
      cevaplar: acikUcluCevaplar(satirlar, kisiId, iterasyonId),
    };
  } catch {
    return { durum: 502 };
  }
}
