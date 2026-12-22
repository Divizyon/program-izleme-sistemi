import "server-only";

import { cacheLife } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Json } from "@/lib/database.types";
import type { Gun } from "@/lib/devam";
import { getServerEnv } from "@/lib/env";
import {
  programUrunSayilari,
  type ProgramUrunSayilari,
} from "@/lib/gelisim-programi";
import {
  gerceklesenUrunSayimi,
  type SayimDonemi,
} from "@/lib/gerceklesen-urun-sayimi";
import {
  gerceklesenOzeti,
  urunEkipleri,
  type GerceklesenOzeti,
  type UrunEkipleri,
} from "@/lib/marketplace-ozeti";
import {
  MARKETPLACE_GORUNUMU,
  MARKETPLACE_IZIN_KAYNAGI,
  MARKETPLACE_KAYNAGI,
  MARKETPLACE_SEMASI,
  marketplaceUrunleriniOku,
  type MarketplaceOkumaBagimliliklari,
  type MarketplaceOkumaSonucu,
} from "@/lib/marketplace-urunleri";
import {
  loguDene,
  okumaHatasiKaydi,
  okumaSonucunuKaydet,
} from "@/lib/okuma-logu";
import { oturumuOku } from "@/lib/oturum";
import { OZET_ONBELLEGI } from "@/lib/ozet-onbellegi";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";
import { kisiselVeriyiGorebilir } from "@/lib/yetki";

// Marketplace ürün görünümünün veritabanı işleri (T-4.3 · T-4.4, K4).
//
// Marketplace ürünlerini okuyan her ekran buradaki marketplaceUrunleriniGetir()
// fonksiyonunu kullanır; görünümü kendisi okumaz. Saf doğrulama ve sprint/ekip
// eşleştirme kuralları lib/marketplace-urunleri.ts'te.
//
// - Rol ve izin kullanıcının oturumuyla: getClaims() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünüme hiç gidilmez.
// - Görünüm, eşleşmeyen kayıt ve aktarım log'u service_role ile.
// - Kişi düzeyi veri (member_user_ids) rol matrisine göre sunucuda süzülür.

/** Bir istekte sorulan kimlik sayısı; URL kısa kalsın. */
const PARCA = 100;

/** Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

const URUN_KOLONLARI =
  "product_id, name, maturity, source, sprint_id, member_user_ids, published_at, status, updated_at, product_path, is_past_period, " +
  // E4-T09 (dv#302)
  "category, category_label, platform_labels, technology_labels, cover_image_key, gallery_image_keys";

/** marketplace şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function marketplace(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(
    MARKETPLACE_SEMASI,
  );
}

export const marketplaceBagimliliklari: MarketplaceOkumaBagimliliklari = {
  async izinVar() {
    const oturum = await oturumuOku();
    if (!oturum?.rol) return false;
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .rpc("has_permission", {
        p_app: "izleme",
        p_resource: MARKETPLACE_IZIN_KAYNAGI,
        p_action: "read",
      });
    if (error) throw new Error(`İzin okunamadı: ${error.message}`);
    return data === true;
  },

  async kisiGorebilir() {
    const oturum = await oturumuOku();
    return kisiselVeriyiGorebilir(oturum?.rol ?? null);
  },

  async oku() {
    // PostgREST 1000 satırda keser; sıra kesin (updated_at, product_id) olsun ki
    // sayfalar arasında satır atlanmasın.
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      marketplace()
        .from(MARKETPLACE_GORUNUMU)
        .select(URUN_KOLONLARI)
        .order("updated_at", { ascending: true })
        .order("product_id", { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(`${MARKETPLACE_GORUNUMU} okunamadı: ${hata.message}`);
    }
    return satirlar;
  },

  async ortakKatilimcilar(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const bulunan = new Set<string>();
    // Parçalar birbirini beklemez (Performans 4).
    const parcalar: (typeof kimlikler)[number][][] = [];
    for (let i = 0; i < kimlikler.length; i += PARCA)
      parcalar.push(kimlikler.slice(i, i + PARCA));
    const sonuclar = await Promise.all(
      parcalar.map((parca) =>
        supabase.schema("ortak").from("users").select("id").in("id", parca),
      ),
    );
    for (const { data, error } of sonuclar) {
      if (error) throw new Error(`Kişiler okunamadı: ${error.message}`);
      for (const u of data) bulunan.add(u.id);
    }
    return bulunan;
  },

  async ortakSprintler(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const bulunan = new Set<number>();
    // Parçalar birbirini beklemez (Performans 4).
    const parcalar: (typeof kimlikler)[number][][] = [];
    for (let i = 0; i < kimlikler.length; i += PARCA)
      parcalar.push(kimlikler.slice(i, i + PARCA));
    const sonuclar = await Promise.all(
      parcalar.map((parca) =>
        supabase.schema("ortak").from("sprints").select("id").in("id", parca),
      ),
    );
    for (const { data, error } of sonuclar) {
      if (error) throw new Error(`Sprint'ler okunamadı: ${error.message}`);
      for (const s of data) bulunan.add(s.id);
    }
    return bulunan;
  },

  async eslesmeyenleriYaz(kayitlar) {
    const izleme = servisIstemcisi().schema("izleme");
    // Kayıt başına RPC; birbirini beklemez (Performans 4).
    const sonuclar = await Promise.all(
      kayitlar.map((k) =>
        izleme.rpc("record_unmatched", {
          p_source: k.kaynak,
          p_source_record_id: k.kaynakKayitKimligi,
          p_field: k.alan,
          p_reason: k.neden,
        }),
      ),
    );
    const hata = sonuclar.find((s) => s.error)?.error;
    if (hata) throw new Error(`Eşleşmeyen kayıt yazılamadı: ${hata.message}`);
  },

  siteAdresi() {
    return getServerEnv().MARKETPLACE_SITE_URL ?? null;
  },

  async logYaz(log) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("import_log")
      .insert({
        source: MARKETPLACE_KAYNAGI,
        mode: "screen",
        started_at: log.baslangic.toISOString(),
        finished_at: log.bitis.toISOString(),
        result: log.sonuc,
        processed: log.islenen,
        rejected: log.reddedilen,
        errors: log.hatalar as unknown as NonNullable<Json>,
      });
    if (error) throw new Error(`Aktarım log'u yazılamadı: ${error.message}`);
  },
};

/** izleme.marketplace_* fonksiyonları database.types.ts'te yok; sonuçlar Zod ile doğrulanır. */
async function izlemeOzeti(
  ad: string,
  argumanlar: Record<string, unknown>,
): Promise<unknown> {
  const { data, error } = await (servisIstemcisi() as unknown as SupabaseClient)
    .schema("izleme")
    .rpc(ad, argumanlar);
  if (error) throw new Error(`izleme.${ad} okunamadı: ${error.message}`);
  return data;
}

/**
 * Ürünlerin ekibi (ortak.squad_members okunmaz). Yalnız marketplaceUrunleriniOku
 * izin verdikten sonra çağrılır. Okunamazsa null.
 */
export async function urunEkipleriniOku(
  bugun: Gun,
  urunId?: string,
): Promise<UrunEkipleri | null> {
  try {
    return urunEkipleri(
      await izlemeOzeti("marketplace_urun_ekipleri", {
        p_bugun: bugun,
        p_urun: urunId ?? null,
      }),
    );
  } catch (hata) {
    console.error(hata);
    return null;
  }
}

/** Dönemin ürün sayıları; ürün ve üye kimliği içermez. */
async function gerceklesenSayilari(
  bas: Gun,
  bit: Gun,
  bugun: Gun,
): Promise<GerceklesenOzeti> {
  "use cache: remote";
  cacheLife(OZET_ONBELLEGI);
  return gerceklesenOzeti(
    await izlemeOzeti("marketplace_gerceklesen_ozeti", {
      p_bas: bas,
      p_bit: bit,
      p_bugun: bugun,
    }),
  );
}

export type GerceklesenOkumaSonucu =
  | { durum: "yetkisiz" }
  | { durum: "hata" }
  | ({ durum: "tamam" } & GerceklesenOzeti);

/**
 * Dönemin gerçekleşen ürün sayıları (E6-T10); ürün satırı okunmaz. Okuma
 * import_log'a yazılır. Eşleşmeyen kayıtları /uretim'in okuması yazar.
 * `izinVar` yalnız oturumsuz ay sonu işinde verilir.
 */
export async function gerceklesenOzetiniOku(
  donem: SayimDonemi,
  bugun: Gun,
  izinVar: () => Promise<boolean> = marketplaceBagimliliklari.izinVar,
): Promise<GerceklesenOkumaSonucu> {
  try {
    if (!(await izinVar())) return { durum: "yetkisiz" };
  } catch (hata) {
    console.error(hata);
    return { durum: "hata" };
  }
  const baslangic = new Date();
  try {
    const ozet = await gerceklesenSayilari(donem.baslangic, donem.bitis, bugun);
    const bitis = new Date();
    okumaSonucunuKaydet(MARKETPLACE_KAYNAGI, "success", bitis);
    await loguDene(MARKETPLACE_KAYNAGI, () =>
      marketplaceBagimliliklari.logYaz({
        baslangic,
        bitis,
        sonuc: "success",
        islenen: ozet.satir,
        reddedilen: 0,
        hatalar: [],
      }),
    );
    return { durum: "tamam", ...ozet };
  } catch (hata) {
    console.error(hata);
    const bitis = new Date();
    okumaSonucunuKaydet(MARKETPLACE_KAYNAGI, "failed", bitis);
    await loguDene(MARKETPLACE_KAYNAGI, () =>
      marketplaceBagimliliklari.logYaz({
        baslangic,
        bitis,
        sonuc: "failed",
        islenen: 0,
        reddedilen: 0,
        hatalar: [okumaHatasiKaydi("okuma", hata)],
      }),
    );
    return { durum: "hata" };
  }
}

/** Marketplace görsellerinin özel bucket'ı (dv, marketplace medya). */
const GORSEL_BUCKET = "marketplace-product-images";

/** Görsel bağlantısının geçerlilik süresi (TL, 18 Aralık: 1 saat). */
const GORSEL_IMZA_SURESI_SN = 60 * 60;

/**
 * Görsel anahtarlarını süreli imzalı bağlantıya çevirir (E4-T09). Görseller
 * kopyalanmaz. İmzalanamayan anahtar haritada olmaz; ekran o görseli boş
 * alanla gösterir. Hata okumayı durdurmaz.
 */
export async function urunGorselleriniImzala(
  anahtarlar: readonly string[],
): Promise<ReadonlyMap<string, string>> {
  const harita = new Map<string, string>();
  const tekil = [...new Set(anahtarlar)];
  if (tekil.length === 0) return harita;
  const { data, error } = await servisIstemcisi()
    .storage.from(GORSEL_BUCKET)
    .createSignedUrls(tekil, GORSEL_IMZA_SURESI_SN);
  if (error) {
    console.error(
      `[marketplace] Görsel bağlantıları üretilemedi: ${error.message}`,
    );
    return harita;
  }
  for (const d of data)
    if (d.path && d.signedUrl) harita.set(d.path, d.signedUrl);
  return harita;
}

/** Ekran açılışı ve "Yenile" için tek giriş noktası. */
export function marketplaceUrunleriniGetir(): Promise<MarketplaceOkumaSonucu> {
  return marketplaceUrunleriniOku(marketplaceBagimliliklari);
}

/** Ürünün gelişim programı (categories.unit) ve dönem adı (periods.name). */
export interface UrunDalDonemi {
  dal: string | null;
  donem: string | null;
}

/**
 * Sprint ürünleri V8 için dal ve dönem (veri-kontrol2, 20 Aralık): görünümde
 * bu iki bilgi yok; categories.unit ve products.period_id → periods.name
 * service_role ile ayrıca okunur. İzin kontrolü marketplaceUrunleriniOku'da
 * yapılmış olmalı (çağıran yalnız "tamam" sonuçtan sonra çağırır). Okunamazsa
 * null; ekran dal ve dönemi "Veri yok" gösterir.
 */
export async function urunDalDonemleriniOku(): Promise<ReadonlyMap<
  string,
  UrunDalDonemi
> | null> {
  const mp = marketplace();
  const [urunler, kategoriler, donemler] = await Promise.all([
    sayfaliOku((bas, son) =>
      mp
        .from("products")
        .select("id, category, period_id")
        .order("id", { ascending: true })
        .range(bas, son),
    ),
    mp.from("categories").select("code, unit"),
    mp.from("periods").select("id, name"),
  ]);
  const hata = urunler.hata ?? kategoriler.error ?? donemler.error;
  if (hata) {
    console.error(`[marketplace] Dal ve dönem okunamadı: ${hata.message}`);
    return null;
  }
  const dal = new Map<string, string>();
  for (const k of (kategoriler.data ?? []) as {
    code: string;
    unit: string | null;
  }[])
    if (k.unit) dal.set(k.code, k.unit);
  const donem = new Map<string, string>();
  for (const d of (donemler.data ?? []) as { id: unknown; name: string }[])
    donem.set(String(d.id), d.name);
  const harita = new Map<string, UrunDalDonemi>();
  for (const u of (urunler.satirlar ?? []) as {
    id: unknown;
    category: string | null;
    period_id: unknown;
  }[])
    harita.set(String(u.id), {
      dal: (u.category && dal.get(u.category)) ?? null,
      donem:
        u.period_id == null ? null : (donem.get(String(u.period_id)) ?? null),
    });
  return harita;
}

/** Dönemin ürünlerinin programlara dağılımı; ürün ve üye kimliği içermez. */
async function programSayilari(
  baslangic: Gun,
  bitis: Gun,
): Promise<ProgramUrunSayilari> {
  "use cache: remote";
  cacheLife(OZET_ONBELLEGI);
  const mp = marketplace();
  const [urunler, kategoriler] = await Promise.all([
    sayfaliOku((bas, son) =>
      mp
        .from(MARKETPLACE_GORUNUMU)
        .select("product_id, category, status, published_at, is_past_period")
        .order("product_id", { ascending: true })
        .range(bas, son),
    ),
    mp.from("categories").select("code, unit"),
  ]);
  const hata = urunler.hata ?? kategoriler.error;
  if (hata) throw new Error(`Program dağılımı okunamadı: ${hata.message}`);
  const satirlar = (urunler.satirlar ?? []) as unknown as {
    product_id: string;
    category: string | null;
    status: "published" | "archived";
    published_at: string | null;
    is_past_period: boolean;
  }[];
  const birim = new Map(
    ((kategoriler.data ?? []) as { code: string; unit: string | null }[]).map(
      (k) => [k.code, k.unit],
    ),
  );
  const urunBirimi = new Map<string, string>();
  for (const u of satirlar) {
    const b = u.category && birim.get(u.category);
    if (b) urunBirimi.set(u.product_id, b);
  }
  const sayim = gerceklesenUrunSayimi(
    satirlar.map((u) => ({
      id: u.product_id,
      durum: u.status,
      ilkYayinTarihi: u.published_at,
      gecmisDonem: u.is_past_period,
      // Program dağılımında kullanılmaz.
      olgunluk: null,
      sprintEslesme: "yok",
      sprintId: null,
      kaynak: null,
      uyeKimlikleri: [],
    })),
    { baslangic, bitis },
  );
  return programUrunSayilari(
    sayim.urunler.map((u) => u.id),
    urunBirimi,
  );
}

/**
 * Dönemin gerçekleşen ürünlerinin gelişim programlarına dağılımı (Direktörlük
 * Özeti · Çıkan ürün, z8r3feekvg). Hangi ürünün sayıldığı E6-T10'un kuralıdır
 * (gerceklesenUrunSayimi); program kategorinin birimidir (categories.unit).
 * Üye kimliği okunmaz. İzin yoksa ya da okunamazsa null.
 */
export async function programUrunSayilariniOku(
  donem: SayimDonemi,
): Promise<ProgramUrunSayilari | null> {
  try {
    if (!(await marketplaceBagimliliklari.izinVar())) return null;
    return await programSayilari(donem.baslangic, donem.bitis);
  } catch (hata) {
    console.error("[marketplace]", hata);
    return null;
  }
}
