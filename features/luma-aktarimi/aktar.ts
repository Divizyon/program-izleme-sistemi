import { z } from "zod";

import {
  LUMA_CSV_EN_BUYUK_BAYT,
  lumaCsvAyristir,
  type SatirHatasi,
} from "@/lib/luma";
import type { LumaAktarimi } from "@/lib/supabase/luma-deposu";
import type { Oturum } from "@/lib/yetki";

import { etkinliklerErisimi } from "../etkinlikler/erisim";

// Luma CSV aktarımının akışı · E10-T06. Server Action (actions.ts) bunu
// çağırır; veritabanı işi dışarıdan verilir ki akış test edilebilsin.
//
//   1. Oturum yoksa 401, Direktörlük değilse 403 (etkinlikler ekranının kuralı).
//   2. Etkinlik ve dosya kontrol edilir (boyut sınırı); dosya okunur.
//   3. CSV ayrıştırılır. Dosya bütünüyle geçersizse yalnız failed log satırı
//      yazılır; geçerliyse satırlar tek işlemde aktarılır (bağlantı, etkinliğin
//      kayıtlarını değiştirme, e-posta eşleşmesi, eşleşmeyenler, import_log).
// import_log'a ve ekrana yalnız satır numarası ve neden gider; kişi verisi yok.

export const AKTARIM_METINLERI = {
  etkinlikSecin: "Etkinlik seçin.",
  dosyaSecin: "Luma'dan indirdiğiniz CSV dosyasını seçin.",
  dosyaBuyuk: `Dosya çok büyük; en çok ${LUMA_CSV_EN_BUYUK_BAYT / 1024} KB olabilir.`,
  aktarilamadi: "Luma kayıtları aktarılamadı. Biraz sonra tekrar deneyin.",
  evtBaskaEtkinlikte:
    "Bu dosyanın Luma etkinliği başka bir etkinliğe bağlı. Doğru etkinliği seçin.",
  etkinlikBaskaEvt:
    "Seçilen etkinliğe daha önce başka bir Luma etkinliğinin dosyası yüklendi.",
  etkinlikYok: "Etkinlik bulunamadı. Sayfayı yenileyip tekrar deneyin.",
} as const;

export type AktarSonucu =
  | { durum: "bos" }
  | { durum: 401 | 403 }
  | { durum: "hata"; mesaj: string }
  | { durum: "reddedildi"; mesaj: string }
  | {
      durum: "aktarildi";
      /** Aktarılan satır (onaylı olmayanlar dahil). */
      satir: number;
      /** Kayıt olan (approved). */
      onayli: number;
      /** E-postası eşleşmeyen kayıt olan. */
      eslesmeyen: number;
      satirHatalari: SatirHatasi[];
    };

const etkinlikKimligi = z.coerce.number().int().positive();

const aktarimSonucu = z.discriminatedUnion("durum", [
  z.object({
    durum: z.literal("tamam"),
    satir: z.number(),
    onayli: z.number(),
    eslesmeyen: z.number(),
  }),
  z.object({ durum: z.literal("evt_baska_etkinlikte") }),
  z.object({ durum: z.literal("etkinlik_baska_evt") }),
  z.object({ durum: z.literal("etkinlik_yok") }),
  z.object({ durum: z.literal("gecersiz_dosya") }),
]);

export interface AktarGirdisi {
  oturum: Oturum;
  /** Formdaki ham değerler (FormData.get). */
  etkinlikDegeri: FormDataEntryValue | null;
  dosya: FormDataEntryValue | null;
  /** izleme.import_luma_registrations; hata fırlatırsa aktarım yapılmamış sayılır. */
  aktar: (a: LumaAktarimi) => Promise<unknown>;
}

export async function lumaCsvsiniAktar({
  oturum,
  etkinlikDegeri,
  dosya,
  aktar,
}: AktarGirdisi): Promise<AktarSonucu> {
  const erisim = etkinliklerErisimi(oturum);
  if (erisim !== 200) return { durum: erisim === 401 ? 401 : 403 };

  const etkinlik = etkinlikKimligi.safeParse(etkinlikDegeri);
  if (!etkinlik.success) {
    return { durum: "hata", mesaj: AKTARIM_METINLERI.etkinlikSecin };
  }
  if (typeof dosya === "string" || dosya === null || dosya.size === 0) {
    return { durum: "hata", mesaj: AKTARIM_METINLERI.dosyaSecin };
  }
  if (dosya.size > LUMA_CSV_EN_BUYUK_BAYT) {
    return { durum: "hata", mesaj: AKTARIM_METINLERI.dosyaBuyuk };
  }

  try {
    const csv = lumaCsvAyristir(await dosya.text());
    if (csv.durum === "gecersiz") {
      // Log yazılamasa da kullanıcı dosyanın neden reddedildiğini görür.
      await aktar({
        etkinlikId: etkinlik.data,
        lumaEtkinlikId: null,
        satirlar: [],
        reddedilen: csv.satirSayisi,
        hatalar: [{ kod: "DOSYA", aciklama: csv.neden }],
      }).catch(() => undefined);
      return { durum: "reddedildi", mesaj: csv.neden };
    }

    const sonuc = aktarimSonucu.parse(
      await aktar({
        etkinlikId: etkinlik.data,
        lumaEtkinlikId: csv.lumaEtkinlikId,
        satirlar: csv.satirlar,
        reddedilen: csv.reddedilenler.length,
        hatalar: csv.reddedilenler.map((h) => ({
          kod: "SATIR",
          satir: h.satir,
          aciklama: h.neden,
        })),
      }),
    );
    switch (sonuc.durum) {
      case "tamam":
        return {
          durum: "aktarildi",
          satir: sonuc.satir,
          onayli: sonuc.onayli,
          eslesmeyen: sonuc.eslesmeyen,
          satirHatalari: csv.reddedilenler,
        };
      case "evt_baska_etkinlikte":
        return {
          durum: "reddedildi",
          mesaj: AKTARIM_METINLERI.evtBaskaEtkinlikte,
        };
      case "etkinlik_baska_evt":
        return {
          durum: "reddedildi",
          mesaj: AKTARIM_METINLERI.etkinlikBaskaEvt,
        };
      case "etkinlik_yok":
      case "gecersiz_dosya":
        return { durum: "hata", mesaj: AKTARIM_METINLERI.etkinlikYok };
    }
  } catch {
    return { durum: "hata", mesaj: AKTARIM_METINLERI.aktarilamadi };
  }
}
