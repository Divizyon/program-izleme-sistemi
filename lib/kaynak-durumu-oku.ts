import "server-only";

import {
  KAYNAKLAR,
  SAYILAN_MODLAR,
  kaynakDurumlari,
  type Kaynak,
  type KaynakDurumu,
  type KaynakOkumasi,
} from "@/lib/kaynak-durumu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

/**
 * Bir kaynağın izleme.import_log'daki son satırını kullanıcının oturumuyla
 * (RLS) okur. Hata fırlatmaz: okunamazsa yalnızca o kaynak "okunamadı" olur.
 */
async function kaynagiOku(kaynak: Kaynak): Promise<KaynakOkumasi> {
  try {
    const supabase = await sunucuIstemcisi();
    let sorgu = supabase
      .schema("izleme")
      .from("import_log")
      .select("finished_at, started_at, result")
      .eq("source", kaynak);
    const modlar = SAYILAN_MODLAR[kaynak];
    if (modlar) sorgu = sorgu.in("mode", [...modlar]);
    const { data, error } = await sorgu
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return { durum: "hata" };
    return { durum: "tamam", satir: data };
  } catch {
    return { durum: "hata" };
  }
}

/**
 * Dört kaynağın import_log'daki son satırını birbirinden bağımsız, aynı anda
 * okur; biçimlemez. Direktörlük özeti (E8-T01) en eski veriyi buradan bulur.
 */
export async function kaynakOkumalariniOku(): Promise<
  Record<Kaynak, KaynakOkumasi>
> {
  const sonuclar = await Promise.all(
    KAYNAKLAR.map(({ kaynak }) =>
      kaynagiOku(kaynak).then((okuma) => [kaynak, okuma] as const),
    ),
  );
  return Object.fromEntries(sonuclar) as Record<Kaynak, KaynakOkumasi>;
}

/** Dört kaynağın durumunu birbirinden bağımsız okur (T-12.3, AC-12.5). */
export async function kaynakDurumlariniOku(): Promise<KaynakDurumu[]> {
  return kaynakDurumlari(await kaynakOkumalariniOku());
}
