import "server-only";

import { istanbulGunu } from "@/lib/devam";
import { gerceklesenUrunSayimi } from "@/lib/gerceklesen-urun-sayimi";
import { guncelProgramDonemi, iterasyondanProgram } from "@/lib/program-secimi";
import { marketplaceUrunleriniGetir } from "@/lib/supabase/marketplace-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { uyariEsiginiOku } from "@/lib/supabase/uyari-esigi-deposu";
import { gecerliUrunHedefi } from "@/lib/urun-hedefi";
import { urunHedefiSatirlariniOku } from "@/lib/urun-hedefi-oku";
import {
  URUN_HEDEFI_GERISINDE,
  urunHedefiKurali as kuralKur,
  type UrunHedefiGirdisi,
} from "@/lib/uyari-urun-hedefi";

// "Ürün hedefinin gerisinde" kuralının veri ucu · E6-T12. Epic 7 (E7-T01) bu
// kuralı Uyarılar sayfası açılınca ya da Yenile'de çağırır.
//
// - Program dönemi: bugünü kapsayan bitişik iterasyon zinciri (ürün hedefi
//   ekranıyla aynı; guncelProgramDonemi). Yoksa uyarı yok.
// - Hedef: izleme.product_targets, anahtar zincirin ilk iterasyonu (E6-T09).
// - Gerçekleşen: Marketplace ürünleri, program dönemi boyunca (E6-T10,
//   gerceklesenUrunSayimi). İzin, okuma ve import_log Marketplace okumasının
//   içinde. Yalnız sayı tutulur; ürün ve kişi bilgisi uyarıya girmez.
// - Hedef ya da ürünler okunamazsa kural hata verir: Epic 7 türü
//   "hesaplanmadı" sayar ve açık uyarısına dokunmaz.
// - Eşik Epic 7'nin ayar tablosundan; yoksa varsayılan %50.

async function oku(): Promise<Omit<UrunHedefiGirdisi, "esikYuzde"> | null> {
  const iterasyonlar = await (
    await sunucuIstemcisi()
  )
    .schema("ortak")
    .from("iterations")
    .select("id, name, starts_on, ends_on");
  if (iterasyonlar.error) throw new Error("Program dönemleri okunamadı.");

  const bugun = istanbulGunu(new Date());
  const program = guncelProgramDonemi(
    iterasyonlar.data.map(iterasyondanProgram),
    bugun,
  );
  if (program === null) return null;

  const [satirlar, urunler] = await Promise.all([
    urunHedefiSatirlariniOku(program.anahtar),
    marketplaceUrunleriniGetir(),
  ]);
  if (satirlar === null) throw new Error("Ürün hedefi okunamadı.");
  if (urunler.durum !== "tamam") {
    throw new Error(`Marketplace ürünleri okunamadı (${urunler.durum}).`);
  }

  return {
    programAnahtari: program.anahtar,
    donem: { baslangic: program.baslangic, bitis: program.bitis },
    bugun,
    hedef: gecerliUrunHedefi(satirlar),
    gerceklesen: gerceklesenUrunSayimi(urunler.urunler, program).toplam,
  };
}

/** Uyarılar sayfasının çağırdığı kural (lib/supabase/uyari-kurallari.ts). */
export const urunHedefiGerisindeKurali = kuralKur({
  oku,
  esik: () => uyariEsiginiOku(URUN_HEDEFI_GERISINDE),
});
