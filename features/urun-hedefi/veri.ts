import "server-only";

import { istanbulGunu } from "@/lib/devam";
import {
  guncelProgramDonemi,
  iterasyondanProgram,
  programDonemleri,
  type ProgramDonemi,
} from "@/lib/program-secimi";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  gecerliUrunHedefi,
  hedefGecmisi,
  programSec,
  type HedefDegisikligi,
  type UrunHedefi,
} from "@/lib/urun-hedefi";
import { urunHedefiSatirlariniOku } from "@/lib/urun-hedefi-oku";

// Ürün hedefi ekranının verisi (E6-T09). Hepsi kullanıcının oturumuyla, RLS
// altında okunur; service_role kullanılmaz:
//   - program dönemleri: ortak.iterations'ın bitişik zincirleri
//   - hedef ve geçmiş: izleme.product_targets
//   - değişikliği yapanın adı: ortak.users (oturum açan herkes okur)
// Katılımcı verisi yok.

export type UrunHedefiVerisi =
  | { durum: "hata" }
  | {
      durum: "tamam";
      programlar: ProgramDonemi[];
      /** Program dönemi yoksa null. */
      program: ProgramDonemi | null;
      hedef: UrunHedefi | null;
      gecmis: (HedefDegisikligi & { kisiAdi: string })[];
    };

export const BILINMEYEN_KISI = "Bilinmeyen kullanıcı";

export async function urunHedefiVerisiniOku(
  programParametresi: string | string[] | undefined,
): Promise<UrunHedefiVerisi> {
  const supabase = await sunucuIstemcisi();
  const iterasyonlar = await supabase
    .schema("ortak")
    .from("iterations")
    .select("id, name, starts_on, ends_on");
  if (iterasyonlar.error) return { durum: "hata" };

  const donemler = iterasyonlar.data.map(iterasyondanProgram);
  const bugun = istanbulGunu(new Date());
  // Hedef program dönemi (bitişik iterasyon zinciri) başınadır; anahtar
  // zincirin ilk iterasyonu (PO, 13 Aralık).
  const programlar = programDonemleri(donemler, bugun);
  const program = programSec(
    programParametresi,
    programlar,
    guncelProgramDonemi(donemler, bugun),
  );
  if (program === null) {
    return { durum: "tamam", programlar, program, hedef: null, gecmis: [] };
  }

  const satirlar = await urunHedefiSatirlariniOku(program.anahtar);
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
    programlar,
    program,
    hedef: gecerliUrunHedefi(satirlar),
    gecmis: degisiklikler.map((d) => ({
      ...d,
      kisiAdi: adlar.get(d.kisiId) ?? BILINMEYEN_KISI,
    })),
  };
}
