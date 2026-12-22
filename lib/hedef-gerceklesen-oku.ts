import "server-only";

import { istanbulGunu } from "@/lib/devam";
import {
  guncelProgramDonemi,
  iterasyondanProgram,
  type ProgramDonemi,
} from "@/lib/program-secimi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { gerceklesenOzetiniOku } from "@/lib/supabase/marketplace-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import {
  hedefGerceklesen,
  type HedefGerceklesen,
  type HedefGirdisi,
} from "@/lib/urun-hedef-gerceklesen";
import { gecerliUrunHedefi } from "@/lib/urun-hedefi";
import { urunHedefiSatirlariniOku } from "@/lib/urun-hedefi-oku";

// Hedef–gerçekleşen bölümünün verisi · E6-T11.
//
// - Program dönemi: bugünkü program dönemi (guncelProgramDonemi; ortak.iterations,
//   RLS). Hedef bu dönemin anahtarıyla okunur (E6-T09 · urunHedefiSatirlariniOku);
//   gerçekleşen ürünler de bütün dönem için sayılır (Yurdalan, 13 Aralık).
// - Ürünler: sayılar hazır gelir (izleme.marketplace_gerceklesen_ozeti,
//   gerceklesenOzetiniOku); ürün satırı ve üyelik okunmaz. Kişi gösterilmediği
//   için erişim kaydı (Kural 5) gerekmez.
// - Sprint adları: ortak.sprints (kullanıcının oturumuyla, RLS).
// - Okumalar aynı anda yapılır; hedef ve ürün sayıları program dönemini bekler.

export type HedefGerceklesenVerisi =
  | { durum: "program_yok" }
  /** Program dönemi okunamadı: bölüm "Veri yok" der. */
  | { durum: "hata" }
  | {
      durum: "tamam";
      donem: Pick<ProgramDonemi, "baslangic" | "bitis">;
      bolum: HedefGerceklesen;
      /** Marketplace'in son güncellemesi; veri yoksa null. */
      sonGuncelleme: SonGuncellemeVerisi | null;
    };

async function okuVeyaNull<T>(
  ad: string,
  is: () => PromiseLike<{ data: T | null; error: { message: string } | null }>,
): Promise<T | null> {
  const { data, error } = await is();
  if (error) {
    console.error(`[hedef-gerceklesen] ${ad} okunamadı`, {
      mesaj: error.message,
    });
    return null;
  }
  return data;
}

export async function hedefGerceklesenVerisiniOku(): Promise<HedefGerceklesenVerisi> {
  const bugun = istanbulGunu(new Date());
  const ortak = (await sunucuIstemcisi()).schema("ortak");

  const donemVeHedef = (async () => {
    const iterasyonlar = await okuVeyaNull("ortak.iterations", () =>
      ortak.from("iterations").select("id, name, starts_on, ends_on"),
    );
    if (iterasyonlar === null) return "hata" as const;
    const donem = guncelProgramDonemi(
      iterasyonlar.map(iterasyondanProgram),
      bugun,
    );
    if (donem === null) return null;
    const [satirlar, okuma] = await Promise.all([
      urunHedefiSatirlariniOku(donem.anahtar),
      gerceklesenOzetiniOku(donem, bugun),
    ]);
    const hedef: HedefGirdisi =
      satirlar === null ? "okunamadi" : gecerliUrunHedefi(satirlar);
    return { donem, hedef, okuma };
  })();

  const [dh, sprintler] = await Promise.all([
    donemVeHedef,
    okuVeyaNull("ortak.sprints", () =>
      ortak.from("sprints").select("id, name, starts_on"),
    ),
  ]);

  if (dh === "hata") return { durum: "hata" };
  if (dh === null) return { durum: "program_yok" };

  // Ürün sayıları okunamazsa yalnızca bu bölüm "Veri yok" der.
  const { okuma } = dh;
  if (okuma.durum !== "tamam") {
    return {
      durum: "tamam",
      donem: dh.donem,
      bolum: hedefGerceklesen({ kaynak: "okunamadi" }),
      sonGuncelleme: null,
    };
  }

  const sonGuncelleme = await okumaGuncellemesi("marketplace");
  return {
    durum: "tamam",
    donem: dh.donem,
    bolum: hedefGerceklesen({
      kaynak: "tamam",
      hedef: dh.hedef,
      sayim: okuma.sayim,
      ekip: okuma.ekip,
      sprintler: new Map(
        (sprintler ?? []).map((s) => [
          String(s.id),
          { ad: s.name, baslangic: s.starts_on },
        ]),
      ),
      ekipAdlari: okuma.ekipAdlari,
    }),
    sonGuncelleme,
  };
}
