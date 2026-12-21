import {
  kritikEsigiDuzenleyebilir,
  kritikEsikDogrula,
  type KritikEsik,
} from "@/lib/kritik-esik";
import type { Oturum } from "@/lib/yetki";

// Kritik eşiği kaydetme akışı (T-25.1). Server Action (actions.ts) bunu
// çağırır; veritabanı işi dışarıdan verilir ki akış test edilebilsin.
//
//   1. Oturum yoksa 401, rol yetmiyorsa 403; değer hiç doğrulanmaz.
//   2. Değer kritikEsikFormSemasi ile doğrulanır; geçersizse uyarı döner,
//      hiçbir şey yazılmaz (önceki değer korunur).
//   3. Değer izleme.critical_thresholds'a yeni satır olarak eklenir
//      (yalnızca ekleme; set_by = oturumdaki kullanıcı). RLS ikinci kez
//      kontrol eder.

export const KAYDEDILEMEDI_MESAJI =
  "Kritik eşik kaydedilemedi. Biraz sonra tekrar deneyin.";

export type KaydetSonucu =
  | { durum: "bos" }
  | { durum: "kaydedildi"; deger: KritikEsik }
  | { durum: "uyari"; uyari: string; girilen: string }
  | { durum: "hata"; mesaj: string }
  | { durum: 401 | 403 };

export interface KaydetGirdisi {
  oturum: Oturum;
  /** Formdaki ham değer (FormData.get). */
  formDegeri: FormDataEntryValue | null;
  /** Satırı ekler; hata fırlatırsa kayıt yapılmamış sayılır. */
  ekle: (satir: { value: KritikEsik; set_by: string }) => Promise<void>;
}

export async function kritikEsigiKaydet({
  oturum,
  formDegeri,
  ekle,
}: KaydetGirdisi): Promise<KaydetSonucu> {
  if (oturum === null) return { durum: 401 };
  if (!kritikEsigiDuzenleyebilir(oturum.rol)) return { durum: 403 };

  const dogrulama = kritikEsikDogrula(formDegeri);
  if (!dogrulama.basarili) {
    return {
      durum: "uyari",
      uyari: dogrulama.uyari,
      girilen: typeof formDegeri === "string" ? formDegeri : "",
    };
  }

  try {
    await ekle({ value: dogrulama.deger, set_by: oturum.kullaniciId });
  } catch {
    return { durum: "hata", mesaj: KAYDEDILEMEDI_MESAJI };
  }
  return { durum: "kaydedildi", deger: dogrulama.deger };
}
