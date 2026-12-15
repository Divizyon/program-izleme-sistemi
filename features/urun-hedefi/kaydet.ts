import {
  programAnahtariSemasi,
  urunHedefiDogrula,
  urunHedefiniDuzenleyebilir,
  type UrunHedefi,
} from "@/lib/urun-hedefi";
import type { Oturum } from "@/lib/yetki";

// Ürün hedefini kaydetme akışı (E6-T09). Server Action (actions.ts) bunu
// çağırır; veritabanı işi dışarıdan verilir ki akış test edilebilsin.
//
//   1. Oturum yoksa 401, rol yetmiyorsa 403; değer hiç doğrulanmaz.
//   2. Program dönemi anahtarı ve hedef Zod ile doğrulanır; anahtar bir
//      program döneminin ilk iterasyonu değilse ya da hedef geçersizse hiçbir
//      şey yazılmaz (önceki hedef korunur).
//   3. Hedef izleme.product_targets'a yeni satır olarak eklenir (yalnızca
//      ekleme; set_by = oturumdaki kullanıcı). Eski değer bir önceki satırda
//      kalır. RLS ve tablodaki kısıt ikinci kez kontrol eder.

export const KAYDEDILEMEDI_MESAJI =
  "Ürün hedefi kaydedilemedi. Biraz sonra tekrar deneyin.";

export const PROGRAM_GECERSIZ_MESAJI =
  "Program dönemi bulunamadı. Sayfayı yenileyip tekrar deneyin.";

export type KaydetSonucu =
  | { durum: "bos" }
  | { durum: "kaydedildi"; deger: UrunHedefi }
  | { durum: "uyari"; uyari: string; girilen: string }
  | { durum: "hata"; mesaj: string }
  | { durum: 401 | 403 };

export interface HedefSatiriEklemesi {
  /** Program döneminin anahtarı: zincirin ilk iterasyonu. */
  iteration_id: number;
  value: UrunHedefi;
  set_by: string;
}

export interface KaydetGirdisi {
  oturum: Oturum;
  /** Formdaki ham değerler (FormData.get). */
  programDegeri: FormDataEntryValue | null;
  hedefDegeri: FormDataEntryValue | null;
  /**
   * Anahtar bir program döneminin ilk iterasyonu mu (programDonemleri)?
   * Okunamazsa hata fırlatır; kayıt yapılmaz.
   */
  programAnahtariMi: (anahtar: number) => Promise<boolean>;
  /** Satırı ekler; hata fırlatırsa kayıt yapılmamış sayılır. */
  ekle: (satir: HedefSatiriEklemesi) => Promise<void>;
}

export async function urunHedefiniKaydet({
  oturum,
  programDegeri,
  hedefDegeri,
  programAnahtariMi,
  ekle,
}: KaydetGirdisi): Promise<KaydetSonucu> {
  if (oturum === null) return { durum: 401 };
  if (!urunHedefiniDuzenleyebilir(oturum.rol)) return { durum: 403 };

  const program = programAnahtariSemasi.safeParse(programDegeri);
  if (!program.success) {
    return { durum: "hata", mesaj: PROGRAM_GECERSIZ_MESAJI };
  }

  const hedef = urunHedefiDogrula(hedefDegeri);
  if (!hedef.basarili) {
    return {
      durum: "uyari",
      uyari: hedef.uyari,
      girilen: typeof hedefDegeri === "string" ? hedefDegeri : "",
    };
  }

  try {
    if (!(await programAnahtariMi(program.data))) {
      return { durum: "hata", mesaj: PROGRAM_GECERSIZ_MESAJI };
    }
    await ekle({
      iteration_id: program.data,
      value: hedef.deger,
      set_by: oturum.kullaniciId,
    });
  } catch {
    return { durum: "hata", mesaj: KAYDEDILEMEDI_MESAJI };
  }
  return { durum: "kaydedildi", deger: hedef.deger };
}
