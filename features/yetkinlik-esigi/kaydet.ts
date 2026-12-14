import type { Oturum } from "@/lib/yetki";
import {
  esikDogrula,
  esikleriDuzenleyebilir,
  yetkinlikKimligiSemasi,
} from "@/lib/yetkinlik-esigi";

// Bir yetkinliğin eşiğini kaydetme akışı (E5-T06). Server Action (actions.ts)
// bunu çağırır; veritabanı işi dışarıdan verilir ki akış test edilebilsin.
//
//   1. Oturum yoksa 401, rol yetmiyorsa 403; değer hiç doğrulanmaz.
//   2. Yetkinlik kimliği (uuid) ve değer Zod ile doğrulanır; geçersizse uyarı
//      döner, hiçbir şey yazılmaz (önceki eşik korunur).
//   3. Değer izleme.competency_thresholds'a yeni satır olarak eklenir
//      (yalnızca ekleme; set_by = oturumdaki kullanıcı). RLS ikinci kez
//      kontrol eder.

export const KAYDEDILEMEDI_MESAJI =
  "Eşik kaydedilemedi. Biraz sonra tekrar deneyin.";
export const YETKINLIK_GECERSIZ =
  "Yetkinlik bulunamadı. Sayfayı yenileyip tekrar deneyin.";

export type EsikKaydetSonucu =
  | { durum: "bos" }
  | { durum: "kaydedildi"; deger: number }
  | { durum: "uyari"; uyari: string; girilen: string }
  | { durum: "hata"; mesaj: string }
  | { durum: 401 | 403 };

export interface EsikSatirEklemesi {
  competency_id: string;
  value: number;
  set_by: string;
}

export interface EsikKaydetGirdisi {
  oturum: Oturum;
  yetkinlikId: FormDataEntryValue | null;
  formDegeri: FormDataEntryValue | null;
  /** Satırı ekler; hata fırlatırsa kayıt yapılmamış sayılır. */
  ekle: (satir: EsikSatirEklemesi) => Promise<void>;
}

export async function yetkinlikEsiginiKaydet({
  oturum,
  yetkinlikId,
  formDegeri,
  ekle,
}: EsikKaydetGirdisi): Promise<EsikKaydetSonucu> {
  if (oturum === null) return { durum: 401 };
  if (!esikleriDuzenleyebilir(oturum.rol)) return { durum: 403 };

  const girilen = typeof formDegeri === "string" ? formDegeri : "";
  const kimlik = yetkinlikKimligiSemasi.safeParse(yetkinlikId);
  if (!kimlik.success) {
    return { durum: "uyari", uyari: YETKINLIK_GECERSIZ, girilen };
  }
  const dogrulama = esikDogrula(formDegeri);
  if (!dogrulama.basarili) {
    return { durum: "uyari", uyari: dogrulama.uyari, girilen };
  }

  try {
    await ekle({
      competency_id: kimlik.data,
      value: dogrulama.deger,
      set_by: oturum.kullaniciId,
    });
  } catch {
    return { durum: "hata", mesaj: KAYDEDILEMEDI_MESAJI };
  }
  return { durum: "kaydedildi", deger: dogrulama.deger };
}
