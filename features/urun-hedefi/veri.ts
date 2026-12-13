import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { iterasyondanProgram, type Program } from "@/lib/program-secimi";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  donemSec,
  gecerliUrunHedefi,
  hedefGecmisi,
  type HedefDegisikligi,
  type UrunHedefi,
} from "@/lib/urun-hedefi";
import { urunHedefiSatirlariniOku } from "@/lib/urun-hedefi-oku";

// Ürün hedefi ekranının verisi (E6-T09). Hepsi kullanıcının oturumuyla, RLS
// altında okunur; service_role kullanılmaz:
//   - dönemler: ortak.iterations
//   - hedef ve geçmiş: izleme.product_targets
//   - değişikliği yapanın adı: ortak.users (oturum açan herkes okur)
// Katılımcı verisi yok.

export type UrunHedefiVerisi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      donemler: Program[];
      /** Dönem yoksa null. */
      donem: Program | null;
      hedef: UrunHedefi | null;
      gecmis: (HedefDegisikligi & { kisiAdi: string })[];
    };

export const BILINMEYEN_KISI = "Bilinmeyen kullanıcı";

export async function urunHedefiVerisiniOku(
  donemParametresi: string | string[] | undefined,
): Promise<UrunHedefiVerisi> {
  const supabase = await sunucuIstemcisi();
  const iterasyonlar = await supabase
    .schema("ortak")
    .from("iterations")
    .select("id, name, starts_on, ends_on");
  if (iterasyonlar.error) return { durum: "hata" };

  const donemler = iterasyonlar.data
    .map(iterasyondanProgram)
    // Ekip listesinin program seçicisiyle ve guncelProgram'la aynı sıra: başlangıcı
    // aynı olan seed ve gerçek iterasyonda bitişi geç olan (gerçek) önce gelir.
    .toSorted(
      (a, b) =>
        b.baslangic.localeCompare(a.baslangic) ||
        b.bitis.localeCompare(a.bitis) ||
        b.id - a.id,
    );
  const donem = donemSec(donemParametresi, donemler, istanbulGunu(new Date()));
  if (donem === null) {
    return { durum: "tamam", donemler, donem, hedef: null, gecmis: [] };
  }

  const satirlar = await urunHedefiSatirlariniOku(donem.id);
  if (satirlar === null) return { durum: "hata" };

  const degisiklikler = hedefGecmisi(satirlar);
  const kisiIdleri = [...new Set(degisiklikler.map((d) => d.kisiId))];
  const adlar = new Map<string, string>();
  if (kisiIdleri.length > 0) {
    const kisiler = await supabase
      .schema("ortak")
      .from("users")
      .select("id, name, surname")
      .in("id", kisiIdleri);
    // Ad okunamazsa geçmiş yine gösterilir; kişi "Bilinmeyen kullanıcı" olur.
    for (const k of kisiler.data ?? []) {
      const ad = `${k.name} ${k.surname}`.trim();
      if (ad !== "") adlar.set(k.id, ad);
    }
  }

  return {
    durum: "tamam",
    donemler,
    donem,
    hedef: gecerliUrunHedefi(satirlar),
    gecmis: degisiklikler.map((d) => ({
      ...d,
      kisiAdi: adlar.get(d.kisiId) ?? BILINMEYEN_KISI,
    })),
  };
}
