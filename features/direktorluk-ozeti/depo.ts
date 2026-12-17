import "server-only";

import type { Ay } from "@/lib/aylik-degisim";
import {
  aySonuKayitAni,
  aySonuSatirlari,
  kayitAnininAyi,
  kayitAyi,
  KISMI_ILK_AY,
  type AySonuSatiri,
} from "@/lib/ay-sonu-kaydi";
import { istanbulGunu, type Gun } from "@/lib/devam";
import { gerceklesenUrunSayimi } from "@/lib/gerceklesen-urun-sayimi";
import { katilimiOku } from "@/lib/gunluk-katilim";
import { gunlukTalepVerisiniOku } from "@/lib/gunluk-talep-okuma";
import { marketplaceUrunleriniOku } from "@/lib/marketplace-urunleri";
import { guncelProgramDonemi, type Program } from "@/lib/program-secimi";
import { sprintBaslangicPlaniniOku } from "@/lib/sprint-baslangic-plani-oku";
import { gelisimBagimliliklari } from "@/lib/supabase/gelisim-deposu";
import { gunlukKatilimBagimliliklari } from "@/lib/supabase/gunluk-katilim-deposu";
import { gunlukTalepBagimliliklari } from "@/lib/supabase/gunluk-talep-deposu";
import { marketplaceBagimliliklari } from "@/lib/supabase/marketplace-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";

import { metrikDegerleri, OZET_METRIKLERI } from "./metrikler";
import {
  kartOkumalariniOku,
  programlariOku,
  type OzetOkuyuculari,
} from "./veri";

// Ay sonu kaydı (E8-T09 · IZL-US8.2.3); depo.ts adı service_role kuralı için (K4). Vercel Cron'un kullanıcı oturumu
// yoktur; kartların okumaları burada service_role ile ve izin sabit "var"
// olarak yapılır. Bu dosya YALNIZ CRON_SECRET'ı doğrulanmış ay sonu rotasından
// (app/api/ay-sonu/route.ts) çağrılır; ekranlar kullanıcının oturumuyla okur.
// Yazılan değerler kartın gösterdiği sayının kendisidir (metrikler.ts).

type Servis = ReturnType<typeof servisIstemcisi>;

/** Kasım 2026 kısmi kaydının günü: ayın son günü. */
const KASIM_SON_GUNU: Gun = "2026-11-30";

/** Kimliği ortak.users'ta olanlar (oturumsuz, service_role). */
async function ortakKullanicilar(
  servis: Servis,
  kimlikler: readonly string[],
): Promise<ReadonlySet<string>> {
  const bulunan = new Set<string>();
  for (let i = 0; i < kimlikler.length; i += 200) {
    const { data, error } = await servis
      .schema("ortak")
      .from("users")
      .select("id")
      .in("id", kimlikler.slice(i, i + 200));
    if (error) throw new Error(`Kişiler okunamadı: ${error.message}`);
    for (const u of data) bulunan.add(u.id);
  }
  return bulunan;
}

function sistemOkuyuculari(servis: Servis): OzetOkuyuculari {
  // Ekranlardaki istemciyle aynı şema; yalnız oturum yerine service_role.
  const istemci = servis as unknown as OzetOkuyuculari["istemci"];
  return {
    istemci,
    katilim: () =>
      katilimiOku({
        ...gunlukKatilimBagimliliklari,
        izinVar: async () => true,
        ortakKatilimcilar: (k) => ortakKullanicilar(servis, k),
      }),
    talep: () =>
      gunlukTalepVerisiniOku({
        ...gunlukTalepBagimliliklari,
        izinVar: async () => true,
        async iterasyonlar() {
          const { data, error } = await servis
            .schema("ortak")
            .from("iterations")
            .select("id, name, starts_on, ends_on");
          if (error) throw new Error(`Program dönemleri: ${error.message}`);
          return data;
        },
      }),
    plan: (id) => sprintBaslangicPlaniniOku(id, istemci),
    gelisim: { ...gelisimBagimliliklari, izinVar: async () => true },
  };
}

/** Ürün hedefi kartının gerçekleşen sayısı (E6-T10 sayımı); okunamazsa null. */
async function urunGerceklesenOku(
  servis: Servis,
  programlar: Program[] | null,
  bugun: Gun,
): Promise<number | null> {
  if (programlar === null) return null;
  const donem = guncelProgramDonemi(programlar, bugun);
  if (donem === null) return null;
  const okuma = await marketplaceUrunleriniOku({
    ...marketplaceBagimliliklari,
    izinVar: async () => true,
    kisiGorebilir: async () => true,
    ortakKatilimcilar: (k) => ortakKullanicilar(servis, k),
    async ortakSprintler(kimlikler) {
      const { data, error } = await servis
        .schema("ortak")
        .from("sprints")
        .select("id")
        .in("id", [...kimlikler]);
      if (error) throw new Error(`Sprintler okunamadı: ${error.message}`);
      return new Set(data.map((s) => s.id));
    },
  });
  if (okuma.durum !== "tamam") return null;
  return gerceklesenUrunSayimi(okuma.urunler, donem).toplam;
}

async function ayinSatirlari(
  servis: Servis,
  o: OzetOkuyuculari,
  ay: Ay,
  bugun: Gun,
  kismi: boolean,
  yalnizKatilim: boolean,
): Promise<AySonuSatiri[]> {
  const programlarSozu = programlariOku(o.istemci);
  const [kartlar, programlar] = await Promise.all([
    kartOkumalariniOku(o, programlarSozu, bugun),
    programlarSozu,
  ]);
  const urunGerceklesen = yalnizKatilim
    ? null
    : await urunGerceklesenOku(servis, programlar, bugun);
  const degerler = metrikDegerleri({ ...kartlar, urunGerceklesen });
  const okumalar = Object.entries(OZET_METRIKLERI)
    .filter(([kod]) => !yalnizKatilim || kod === "katilim")
    .map(([kod, m]) => ({
      anahtar: m.anahtar,
      deger: degerler[kod as keyof typeof degerler],
    }));
  return aySonuSatirlari(ay, okumalar, kismi);
}

export interface AySonuSonucu {
  /** Yazılan satırlar (zaten varsa yeniden yazılmaz). */
  yazilan: { month: string; metric_key: string }[];
}

/**
 * Ay sonu işi. Ayın son günü 23:00–23:59 (TR) arasında çalışırsa o ayın
 * değerlerini yazar; Kasım 2026'nın kısmi kaydı yoksa bir kez yazar (yalnız
 * katılım: diğer kartların bugünkü değeri 30 Kasım'a geri götürülemez).
 * Satır yalnız eklenir; aynı ay ve metrik ikinci kez yazılmaz.
 */
export async function aySonuKaydiniYap(an: Date): Promise<AySonuSonucu> {
  const servis = servisIstemcisi();
  const o = sistemOkuyuculari(servis);
  const tablo = servis.schema("izleme").from("monthly_metric_values" as never);
  const satirlar: AySonuSatiri[] = [];

  const kasim = await servis
    .schema("izleme")
    .from("monthly_metric_values" as never)
    .select("metric_key")
    .eq("month" as never, kayitAyi(KISMI_ILK_AY) as never)
    .limit(1);
  if (kasim.error) throw new Error(`Ay sonu tablosu: ${kasim.error.message}`);
  if (kasim.data.length === 0) {
    satirlar.push(
      ...(await ayinSatirlari(
        servis,
        o,
        KISMI_ILK_AY,
        KASIM_SON_GUNU,
        true,
        true,
      )),
    );
  }

  if (aySonuKayitAni(an)) {
    const ay = kayitAnininAyi(an);
    satirlar.push(
      ...(await ayinSatirlari(
        servis,
        o,
        ay,
        istanbulGunu(an),
        ay === KISMI_ILK_AY,
        false,
      )),
    );
  }

  if (satirlar.length === 0) return { yazilan: [] };
  const { data, error } = await tablo
    .upsert(satirlar as never, {
      onConflict: "month,metric_key",
      ignoreDuplicates: true,
    })
    .select("month, metric_key");
  if (error) throw new Error(`Ay sonu değerleri yazılamadı: ${error.message}`);
  return { yazilan: (data ?? []) as AySonuSonucu["yazilan"] };
}
