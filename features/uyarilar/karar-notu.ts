import { kararNotuSemasi, uyariKimligiSemasi } from "@/lib/uyari-karar";
import type { Oturum } from "@/lib/yetki";

import { uyarilarErisimi } from "./erisim";

// Karar notunu kaydetme akışı (E7-T07, AC-08.1–08.5). Server Action
// (actions.ts) bunu çağırır; veritabanı işleri dışarıdan verilir ki akış test
// edilebilsin.
//
//   1. Oturum yoksa 401; rol yetmiyorsa 403 (Uyarılar ekranıyla aynı karar,
//      lib/yetki.ts). İzin (has_permission('izleme', 'alerts', 'update'))
//      yoksa 403; değer hiç doğrulanmaz, hiçbir şey yazılmaz.
//   2. Uyarı kimliği ve not Zod ile doğrulanır. Boş (yalnız boşluk) not
//      kaydedilmez; önceki not korunur.
//   3. Not, yazan (oturumdaki kullanıcı) ve zaman birlikte yazılır; yalnız
//      son hali saklanır. Açık ya da kapanmış uyarıya yazılır.

export const KAYDEDILEMEDI_MESAJI =
  "Karar notu kaydedilemedi. Biraz sonra tekrar deneyin.";

export const UYARI_BULUNAMADI_MESAJI =
  "Uyarı bulunamadı. Sayfayı yenileyip tekrar deneyin.";

export type KararNotuSonucu =
  | { durum: "bos" }
  | { durum: "kaydedildi"; uyariId: number }
  | { durum: "uyari"; uyariId: number | null; uyari: string; girilen: string }
  | { durum: "hata"; uyariId: number | null; mesaj: string }
  | { durum: 401 | 403 };

export interface KararNotuGirdisi {
  oturum: Oturum;
  /** Formdaki ham değerler (FormData.get). */
  uyariDegeri: FormDataEntryValue | null;
  notDegeri: FormDataEntryValue | null;
  /** has_permission('izleme', 'alerts', 'update'); okunamazsa fırlatır. */
  izinVar: () => Promise<boolean>;
  /** Notu yazar; uyarı yoksa false, hata olursa fırlatır. */
  yaz: (g: {
    uyariId: number;
    not: string;
    yazan: string;
    zaman: string;
  }) => Promise<boolean>;
  /** Saat; testte sabitlenir. */
  simdi?: () => Date;
}

export async function kararNotuKaydet({
  oturum,
  uyariDegeri,
  notDegeri,
  izinVar,
  yaz,
  simdi = () => new Date(),
}: KararNotuGirdisi): Promise<KararNotuSonucu> {
  const erisim = uyarilarErisimi(oturum);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  try {
    if (!(await izinVar())) return { durum: 403 };
  } catch {
    return { durum: "hata", uyariId: null, mesaj: KAYDEDILEMEDI_MESAJI };
  }

  const uyari = uyariKimligiSemasi.safeParse(uyariDegeri);
  if (!uyari.success) {
    return { durum: "hata", uyariId: null, mesaj: UYARI_BULUNAMADI_MESAJI };
  }

  const not = kararNotuSemasi.safeParse(notDegeri);
  if (!not.success) {
    return {
      durum: "uyari",
      uyariId: uyari.data,
      uyari: not.error.issues[0]?.message ?? KAYDEDILEMEDI_MESAJI,
      girilen: typeof notDegeri === "string" ? notDegeri : "",
    };
  }

  try {
    const yazildi = await yaz({
      uyariId: uyari.data,
      not: not.data,
      yazan: oturum.kullaniciId,
      zaman: simdi().toISOString(),
    });
    if (!yazildi) {
      return {
        durum: "hata",
        uyariId: uyari.data,
        mesaj: UYARI_BULUNAMADI_MESAJI,
      };
    }
  } catch {
    return { durum: "hata", uyariId: uyari.data, mesaj: KAYDEDILEMEDI_MESAJI };
  }
  return { durum: "kaydedildi", uyariId: uyari.data };
}
