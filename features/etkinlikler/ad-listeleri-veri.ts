import "server-only";

import { etkinlikVerisiniOku } from "@/lib/etkinlik-verisi-oku";
import {
  etkinlikKayitlariniOku,
  gunlukKatiliminiOku,
} from "@/lib/supabase/gunluk-katilim-deposu";
import { lumaEtkinlikKayitlariniOku } from "@/lib/supabase/luma-deposu";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  adListeleriniKur,
  type AdListeleri,
  type AyrintiliKayit,
} from "./ad-listeleri";
import { etkinlikDurumu } from "./etkinlikler";

// Etkinlik ad listelerinin verisi · E10-T04. Sunucuda kalır: adlar yalnızca
// ad-listeleri-erisim.ts'in kontrolünden ve erişim kaydından sonra
// tarayıcıya gider.
//
// Kayıt olanlar yalnız bu etkinlik için okunur (lumaEtkinlikKayitlariniOku:
// adlar ve e-postayla eşleşen kişiler, E10-T06). Katılanlar Günlük katılımından, adlar ortak.users'tan
// (kullanıcının oturumuyla, RLS). Günlük iki yerde okunur (etkinlikVerisiniOku
// ve burada): kişi satırları T10.1'in modelinde yok (PR açıklamasında açık soru).

/** Bir istekte sorulan kimlik sayısı; URL kısa kalsın. */
const PARCA = 100;

export type AdListesiVerisi =
  { durum: "tamam"; listeler: AdListeleri } | { durum: "etkinlik_yok" };

async function adlariOku(
  kimlikler: readonly string[],
): Promise<Map<string, string>> {
  const adlar = new Map<string, string>();
  if (kimlikler.length === 0) return adlar;
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  for (let i = 0; i < kimlikler.length; i += PARCA) {
    const { data, error } = await ortak
      .from("users")
      .select("id, name, surname")
      .in("id", kimlikler.slice(i, i + PARCA));
    if (error) throw new Error(`Kişiler okunamadı: ${error.message}`);
    for (const u of data) {
      adlar.set(u.id, `${u.name} ${u.surname}`.trim());
    }
  }
  return adlar;
}

export async function adListeleriVerisiniOku(
  etkinlikId: string,
): Promise<AdListesiVerisi> {
  const [sonuc, katilim] = await Promise.all([
    etkinlikVerisiniOku(),
    gunlukKatiliminiOku(),
  ]);
  if (sonuc.durum !== "tamam") return { durum: "etkinlik_yok" };
  const satir = sonuc.veri.satirlar?.find((s) => s.id === etkinlikId);
  if (!satir) return { durum: "etkinlik_yok" };

  // İzin gunlukKatiliminiOku'da denetlendi; yalnız bu etkinliğin kayıtları.
  const [gunlukKayitlari, luma] = await Promise.all([
    katilim.durum === "tamam" ? etkinlikKayitlariniOku(etkinlikId) : null,
    satir.kayit.durum === "var" ? lumaEtkinlikKayitlariniOku(etkinlikId) : null,
  ]);
  const katilimlar =
    gunlukKayitlari?.map((k) => ({
      kullaniciId: k.kisiId,
      durum: k.durum,
    })) ?? null;
  const kayit: AyrintiliKayit =
    satir.kayit.durum !== "var"
      ? satir.kayit
      : luma === null || luma === "hata"
        ? { durum: "bilinmiyor" }
        : { durum: "var", ...luma };
  // Kayıt olanlardan e-postayla eşleşenlerin adları da ortak listeden
  // (karşılaştırma listeleri, E10-T06).
  const adlar = await adlariOku([
    ...new Set([
      ...(katilimlar ?? []).map((k) => k.kullaniciId),
      ...(kayit.durum === "var" ? kayit.kullaniciIdleri : []),
    ]),
  ]);

  return {
    durum: "tamam",
    listeler: adListeleriniKur({
      tur: satir.tur,
      gerceklesti: etkinlikDurumu(satir, new Date()) === "gerceklesti",
      kayit,
      katilimlar,
      adlar,
    }),
  };
}
