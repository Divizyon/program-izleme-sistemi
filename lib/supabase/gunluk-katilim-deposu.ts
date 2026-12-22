import "server-only";

import { cacheLife } from "next/cache";
import { cache } from "react";
import { z } from "zod";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Json } from "@/lib/database.types";
import {
  GUNLUK_KAYNAGI,
  GUNLUK_SEMASI,
  KATILIM_GORUNUMU,
  KATILIM_IZIN_KAYNAGI,
  katilimOzetiniOku,
  type KatilimEtkinligiSatiri,
  type KatilimOkumaBagimliliklari,
  type KatilimOzeti,
  type KatilimOzetiBagimliliklari,
} from "@/lib/gunluk-katilim";
import type { DevamSayisiSatiri } from "@/lib/devam-sayilari";
import type { EtkinlikKaydi } from "@/lib/devam";
import { oturumuOku } from "@/lib/oturum";
import { OZET_ONBELLEGI } from "@/lib/ozet-onbellegi";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// Dijital Günlük katılım görünümünün veritabanı işleri (T-1.1, K4).
//
// Katılım okuyan her ekran (katılımcı listesi, Direktörlük toplu görünümü,
// ekip özeti …) buradaki gunlukKatiliminiOku()'yu kullanır; görünümü kendisi
// okumaz. Okuma mantığı ve doğrulama lib/gunluk-katilim.ts'te.
//
// - Rol ve izin kullanıcının oturumuyla: getClaims() (oturumuOku) ve
//   ortak.has_permission. İzin yoksa görünüme hiç gidilmez.
// - Görünüm, eşleşmeyen kayıt ve aktarım log'u service_role ile.
// - Kişi düzeyi veri döner: ekrana gönderen taraf rol matrisine göre süzer ve
//   gerekiyorsa erişim kaydını yazar (lib/erisim-kaydi.ts).

/** Bir istekte sorulan kimlik sayısı; URL kısa kalsın. */
const PARCA = 100;

/**
 * Görünüm ya da şema henüz yoksa PostgREST'in döndüğü kodlar. Görünüm
 * divizyon-veri#135 ile gelecek; o zamana kadar ekran "veri yok" der.
 */
const GORUNUM_YOK_KODLARI = new Set([
  "PGRST205",
  "PGRST106",
  "42P01",
  // Fonksiyon dev'de henüz yok.
  "PGRST202",
  "42883",
]);

/** gunluk şeması database.types.ts'te yok; satırlar Zod ile doğrulanır. */
function gunluk(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema(GUNLUK_SEMASI);
}

export const gunlukKatilimBagimliliklari: KatilimOkumaBagimliliklari = {
  async izinVar() {
    const oturum = await oturumuOku();
    if (!oturum?.rol) return false;
    const supabase = await sunucuIstemcisi();
    const { data, error } = await supabase
      .schema("ortak")
      .rpc("has_permission", {
        p_app: "izleme",
        p_resource: KATILIM_IZIN_KAYNAGI,
        p_action: "read",
      });
    if (error) throw new Error(`İzin okunamadı: ${error.message}`);
    return data === true;
  },

  /** @deprecated 21 Aralık: hesap divizyon-veri'de (izleme.gunluk_*). Ekranlar çağırmaz; kaldırma kararı Selçuk'ta. */
  async oku() {
    // Görünüm etkinlik × katılımcı; PostgREST 1000 satırda keser. Sayfa sayfa
    // okunur, sıra kesin (etkinlik zamanı, etkinlik, kişi) olsun ki sayfalar
    // arasında satır atlanmasın.
    const { satirlar, hata } = await sayfaliOku((bas, son) =>
      gunluk()
        .from(KATILIM_GORUNUMU)
        .select(
          "event_id, event_title, event_kind, event_date, event_starts_at, event_ends_at, user_id, squad_id, status, source, checked_in_at",
        )
        .order("event_starts_at", { ascending: true })
        .order("event_id", { ascending: true })
        .order("user_id", { ascending: true })
        .range(bas, son),
    );
    if (hata) {
      if (GORUNUM_YOK_KODLARI.has(hata.code)) return null;
      throw new Error(`${KATILIM_GORUNUMU} okunamadı: ${hata.message}`);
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

  async logYaz(log) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("import_log")
      .insert({
        source: GUNLUK_KAYNAGI,
        // Ekran açılışı ve Yenile (divizyon-veri 20261211000200).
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

/** izleme şemasının bu dosyadaki fonksiyonları database.types.ts'te yok; sonuçlar Zod ile doğrulanır. */
function izlemeRpc(
  ad: string,
  argumanlar: Record<string, unknown>,
): Promise<{ data: unknown; error: { message: string; code: string } | null }> {
  return (servisIstemcisi() as unknown as SupabaseClient)
    .schema("izleme")
    .rpc(ad, argumanlar) as never;
}

const sayi = z.number().int().nonnegative();
const durumSemasi = z
  .array(
    z.object({
      satir: sayi,
      etkinlik: sayi,
      eslesmeyen: z.array(z.string()).nullable(),
    }),
  )
  .length(1);
const etkinlikSemasi = z.array(
  z.object({
    event_id: z.union([z.number(), z.string()]),
    title: z.string().nullable(),
    kind: z.string().nullable(),
    event_date: z.string(),
    starts_at: z.string(),
    ends_at: z.string().nullable(),
    katildi: sayi,
    online: sayi,
    mazeretli: sayi,
    katilmadi: sayi,
    katilan: sayi,
    eslesmeyen: sayi,
    katilan_ekipleri: z.array(z.string().nullable()).nullable(),
  }),
);
const devamSemasi = z.array(
  z.object({
    anahtar: z.string(),
    kisi_id: z.string(),
    katildi: sayi,
    katilmadi: sayi,
    online: sayi,
    mazeretli: sayi,
    payda: sayi,
  }),
);

/** Fonksiyonu çağırır, sonucu doğrular; hata verirse fırlatır. */
async function oku<T>(
  ad: string,
  argumanlar: Record<string, unknown>,
  sema: z.ZodType<T>,
): Promise<T> {
  const { data, error } = await izlemeRpc(ad, argumanlar);
  if (error)
    throw Object.assign(new Error(`izleme.${ad} okunamadı: ${error.message}`), {
      code: error.code,
    });
  return sema.parse(data);
}

/** Program etkinliklerinin katılım sayıları (Etkinlikler ekranı); p_kisiler program üyeleri. */
export async function katilimEtkinlikleriniOku(
  kisiler: readonly string[] | null,
): Promise<KatilimEtkinligiSatiri[]> {
  const satirlar = await oku(
    "gunluk_katilim_etkinlikleri",
    { p_kisiler: kisiler },
    etkinlikSemasi,
  );
  return satirlar.map((s) => ({
    ...s,
    katilan_ekipleri: s.katilan_ekipleri ?? [],
  }));
}

/** Bütün etkinliklerin sayıları; kişi kimliği almaz ve döndürmez. */
async function tumKatilimEtkinlikleri(): Promise<KatilimEtkinligiSatiri[]> {
  "use cache: remote";
  cacheLife(OZET_ONBELLEGI);
  return katilimEtkinlikleriniOku(null);
}

const durumDegeri = z.enum(["attended", "absent", "excused", "online"]);
const kisiKaydiSemasi = z.array(
  z.object({ event_id: z.union([z.number(), z.string()]), status: z.string() }),
);
const etkinlikKaydiSemasi = z.array(
  z.object({
    user_id: z.string(),
    squad_id: z.union([z.number(), z.string()]).nullable(),
    status: z.string(),
    eslesti: z.boolean(),
  }),
);

/**
 * Tek kişinin katılım kayıtları (katılımcı detayı). Yalnız
 * gunlukKatiliminiOku izin verdikten sonra çağrılır; dört değer dışındaki
 * durumlar eski doğrulamadaki gibi sayılmaz.
 */
export async function kisiKatilimlariniOku(
  kisi: string,
): Promise<EtkinlikKaydi[]> {
  const satirlar = await oku(
    "gunluk_kisi_katilimlari",
    { p_kisi: kisi },
    kisiKaydiSemasi,
  );
  return satirlar.flatMap((s) => {
    const durum = durumDegeri.safeParse(s.status);
    return durum.success
      ? [
          {
            katilimciId: kisi,
            etkinlikId: String(s.event_id),
            durum: durum.data,
          },
        ]
      : [];
  });
}

/**
 * Tek etkinliğin kayıtları (ad listeleri). Yalnız gunlukKatiliminiOku izin
 * verdikten sonra çağrılır.
 */
export async function etkinlikKayitlariniOku(etkinlik: string) {
  const satirlar = await oku(
    "gunluk_etkinlik_katilimlari",
    { p_etkinlik: Number(etkinlik) },
    etkinlikKaydiSemasi,
  );
  return satirlar.flatMap((s) => {
    const durum = durumDegeri.safeParse(s.status);
    return durum.success
      ? [
          {
            kisiId: s.user_id,
            ekipId: s.squad_id === null ? null : String(s.squad_id),
            durum: durum.data,
            eslesti: s.eslesti,
          },
        ]
      : [];
  });
}

export const gunlukKatilimOzetiBagimliliklari: KatilimOzetiBagimliliklari = {
  izinVar: gunlukKatilimBagimliliklari.izinVar,
  eslesmeyenleriYaz: gunlukKatilimBagimliliklari.eslesmeyenleriYaz,
  logYaz: gunlukKatilimBagimliliklari.logYaz,

  async durum() {
    try {
      const [d] = await oku("gunluk_katilim_durumu", {}, durumSemasi);
      return { satir: d.satir, eslesmeyen: d.eslesmeyen ?? [] };
    } catch (hata) {
      // Görünüm ya da fonksiyon henüz yoksa ekran "veri yok" der.
      if (GORUNUM_YOK_KODLARI.has((hata as { code?: string }).code ?? ""))
        return null;
      throw hata;
    }
  },

  etkinlikler: tumKatilimEtkinlikleri,

  async devamSayilari(istek): Promise<DevamSayisiSatiri[]> {
    return oku(
      "gunluk_devam_sayilari",
      {
        p_kisiler: istek.kisiler,
        p_pencereler: istek.pencereler,
        p_etkinlikler: istek.etkinlikler.map(Number),
        // Pencereler bugünle zaten kırpılı (lib/devam-sayilari.ts).
        p_bugun: "9999-12-31",
      },
      devamSemasi,
    );
  },
};

/**
 * Ekran açılışı ve "Yenile" için tek giriş noktası.
 * cache(): ana sayfada birden çok kart aynı istekte çağırır; okuma ve
 * import_log satırı istek başına bir kez olur (React cache istek kapsamlıdır).
 */
export const gunlukKatiliminiOku = cache((): Promise<KatilimOzeti> =>
  katilimOzetiniOku(gunlukKatilimOzetiBagimliliklari),
);
