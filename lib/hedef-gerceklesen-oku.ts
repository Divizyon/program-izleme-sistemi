import "server-only";

import { istanbulGunu } from "@/lib/devam";
import type { EkipUyeligi } from "@/lib/ekip-devam-girdisi";
import {
  ekipDagilimi,
  gerceklesenUrunSayimi,
} from "@/lib/gerceklesen-urun-sayimi";
import {
  marketplaceUrunleriniOku,
  type MarketplaceOkumaSonucu,
} from "@/lib/marketplace-urunleri";
import {
  guncelProgramDonemi,
  iterasyondanProgram,
  type ProgramDonemi,
} from "@/lib/program-secimi";
import type { SonGuncellemeVerisi } from "@/lib/son-guncelleme";
import { okumaGuncellemesi } from "@/lib/son-guncelleme-oku";
import { marketplaceBagimliliklari } from "@/lib/supabase/marketplace-deposu";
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
// - Ürünler: Epic 1'in Marketplace okuması (izin kontrolü, service_role,
//   import_log ve eşleşmeyen kayıtlar orada). Ekip dağılımı ürün üyelerinin
//   güncel ekibine göre olduğu için okuma kişi verisi süzülmeden yapılır
//   (Selçuk, #222 notu); üye kimlikleri yalnızca burada, sunucuda kullanılır.
//   Bölüme yalnızca sayılar gider; kişi gösterilmediği için erişim kaydı
//   (Kural 5) gerekmez.
// - Üyelikler, ekip ve sprint adları: ortak.squad_members, ortak.squads,
//   ortak.sprints (kullanıcının oturumuyla, RLS).
// - Okumalar aynı anda yapılır; yalnızca hedef, program dönemini bekler.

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
    const satirlar = await urunHedefiSatirlariniOku(donem.anahtar);
    const hedef: HedefGirdisi =
      satirlar === null ? "okunamadi" : gecerliUrunHedefi(satirlar);
    return { donem, hedef };
  })();

  const urunler = marketplaceUrunleriniOku({
    ...marketplaceBagimliliklari,
    // Ekip dağılımı için üye kimlikleri gerekli; tarayıcıya gitmez.
    kisiGorebilir: async () => true,
  }).catch((hata: unknown): MarketplaceOkumaSonucu => {
    console.error("[hedef-gerceklesen] Marketplace okunamadı", {
      mesaj: hata instanceof Error ? hata.message : String(hata),
    });
    return { durum: "hata", mesaj: "" };
  });

  const [dh, okuma, uyelikler, ekipler, sprintler] = await Promise.all([
    donemVeHedef,
    urunler,
    okuVeyaNull<EkipUyeligi[]>("ortak.squad_members", () =>
      ortak
        .from("squad_members")
        .select("squad_id, user_id, member_role, joined_on, left_on"),
    ),
    okuVeyaNull("ortak.squads", () => ortak.from("squads").select("id, name")),
    okuVeyaNull("ortak.sprints", () =>
      ortak.from("sprints").select("id, name, starts_on"),
    ),
  ]);

  if (dh === "hata") return { durum: "hata" };
  if (dh === null) return { durum: "program_yok" };

  // Ürünler ya da ekip dağılımının dayandığı üyelikler okunamazsa yalnızca
  // bu bölüm "Veri yok" der.
  if (okuma.durum !== "tamam" || uyelikler === null) {
    return {
      durum: "tamam",
      donem: dh.donem,
      bolum: hedefGerceklesen({ kaynak: "okunamadi" }),
      sonGuncelleme: null,
    };
  }

  const sayim = gerceklesenUrunSayimi(okuma.urunler, dh.donem);
  const sonGuncelleme = await okumaGuncellemesi("marketplace");
  return {
    durum: "tamam",
    donem: dh.donem,
    bolum: hedefGerceklesen({
      kaynak: "tamam",
      hedef: dh.hedef,
      sayim,
      ekip: ekipDagilimi(sayim.urunler, uyelikler, bugun),
      sprintler: new Map(
        (sprintler ?? []).map((s) => [
          String(s.id),
          { ad: s.name, baslangic: s.starts_on },
        ]),
      ),
      ekipAdlari: new Map((ekipler ?? []).map((e) => [e.id, e.name])),
    }),
    sonGuncelleme,
  };
}
