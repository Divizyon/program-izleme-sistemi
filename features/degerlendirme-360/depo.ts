import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { connection } from "next/server";

import { GORUNEN_SONUC_DURUMU } from "@/lib/degerlendirme-360/okuma";
import {
  PROGRAM_EKIBI_KOLONLARI,
  programEkipleri,
} from "@/lib/program-ekipleri";
import { sayfaliOku } from "@/lib/sayfali-oku";
import { degerlendirme360Bagimliliklari } from "@/lib/supabase/degerlendirme-360-deposu";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import {
  EKIP_ILISKI_KOLONLARI,
  EKIP_SONUC_KOLONLARI,
  EKIP_TUR_KOLONLARI,
  type EkipUyeleriBagimliliklari,
} from "./ekip-uyeleri";

// Yalnız 360 ekranlarının (ekip detayı E6-T04, açık uçlu cevaplar E5-T11)
// veritabanı işleri. 360 ekranının ortak okuması (görünümler, izin, kişiler,
// eşleşmeyen kayıt, import_log) lib/supabase/degerlendirme-360-deposu.ts'te.

/**
 * deg360 şeması database.types.ts'te yok (görünümler yalnızca service_role'e
 * açık, tip üretimine girmiyor). Satırlar Zod ile doğrulandığı için şema
 * burada tipsiz okunur.
 */
function deg360(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema("deg360");
}

/** Sayfalı okuma için hata türü (PostgREST). */
type SorguHatasi = { code: string; message: string };

/** Görünümü sayfa sayfa okur; sıra kesin olsun diye kolonlara göre sıralanır. */
async function sayfali(
  sorgu: (
    bas: number,
    son: number,
  ) => PromiseLike<{ data: unknown[] | null; error: SorguHatasi | null }>,
  gorunum: string,
): Promise<unknown[]> {
  const { satirlar, hata } = await sayfaliOku(sorgu);
  if (hata) throw new Error(`${gorunum} okunamadı: ${hata.message}`);
  return satirlar;
}

/**
 * Ekip detayının (E6-T04) bağımlılıkları. 360° ekranıyla aynı izin, kişi
 * listesi, log ve erişim kaydı; görünümler yalnızca seçili sprint ve ekip için
 * okunur (bütün 360 verisi okunmaz).
 *
 * - pizle_360_v1: sprint_id ve team_id ile, yalnızca yayımlanmış dönemler.
 * - pizle_360_tur_v1: bu dönemlerin, bu üyelerin rol seviyeleri.
 * - pizle_360_iliski_v1: yalnızca akran sayımı için; değerlendiren ekrana
 *   gitmez.
 * Tür ve ilişki okumaları birbirini beklemez; ikisi de dönem ve üye
 * kimliklerine bağlı olduğu için ilk okumadan sonra başlar.
 */
export const ekipUyeleriBagimliliklari: EkipUyeleriBagimliliklari = {
  izinler: degerlendirme360Bagimliliklari.izinler,
  kisiler: degerlendirme360Bagimliliklari.kisiler,
  logYaz: degerlendirme360Bagimliliklari.logYaz,
  erisimDeposu: erisimKaydiDeposu,

  async oku(sprintId, ekipId) {
    const sonuclar = await sayfali(
      (bas, son) =>
        deg360()
          .from("pizle_360_v1")
          .select(EKIP_SONUC_KOLONLARI)
          .eq("sprint_id", sprintId)
          .eq("team_id", ekipId)
          .eq("result_status", GORUNEN_SONUC_DURUMU)
          .order("period_id", { ascending: true })
          .order("participant_id", { ascending: true, nullsFirst: true })
          .order("indicator", { ascending: true })
          .order("competency_id", { ascending: true, nullsFirst: true })
          .range(bas, son),
      "pizle_360_v1",
    );
    const donemler = new Set<string>();
    const uyeler = new Set<string>();
    for (const s of sonuclar as {
      period_id?: unknown;
      participant_id?: unknown;
    }[]) {
      if (typeof s.period_id === "string") donemler.add(s.period_id);
      if (typeof s.participant_id === "string") uyeler.add(s.participant_id);
    }
    if (donemler.size === 0 || uyeler.size === 0) {
      return { sonuclar, turler: [], iliskiler: [] };
    }
    const donemListesi = [...donemler];
    const uyeListesi = [...uyeler];
    const [turler, iliskiler] = await Promise.all([
      sayfali(
        (bas, son) =>
          deg360()
            .from("pizle_360_tur_v1")
            .select(EKIP_TUR_KOLONLARI)
            .in("period_id", donemListesi)
            .in("participant_id", uyeListesi)
            .order("period_id", { ascending: true })
            .order("participant_id", { ascending: true })
            .order("competency_id", { ascending: true })
            .order("rater_type", { ascending: true })
            .range(bas, son),
        "pizle_360_tur_v1",
      ),
      sayfali(
        (bas, son) =>
          deg360()
            .from("pizle_360_iliski_v1")
            .select(EKIP_ILISKI_KOLONLARI)
            .in("period_id", donemListesi)
            .in("ratee_id", uyeListesi)
            .order("period_id", { ascending: true })
            .order("ratee_id", { ascending: true })
            .order("rater_id", { ascending: true })
            .order("rater_type", { ascending: true })
            .range(bas, son),
        "pizle_360_iliski_v1",
      ),
    ]);
    return { sonuclar, turler, iliskiler };
  },
};

/**
 * Ekibin yayımlanmış 360 sonucu olan son sprinti (service_role; rol önce
 * kontrol edilir). Uyarı bağlantısında sprint yoktur. Sonuç yoksa null.
 */
export async function ekibinSonSprinti(ekipId: number): Promise<number | null> {
  const { data, error } = await deg360()
    .from("pizle_360_donem_v1")
    .select("sprint_id")
    .eq("team_id", ekipId)
    .eq("result_status", GORUNEN_SONUC_DURUMU)
    .not("sprint_id", "is", null)
    .order("sprint_starts_on", { ascending: false })
    .limit(1);
  if (error) throw new Error(`Son sprint okunamadı: ${error.message}`);
  return (data?.[0]?.sprint_id as number | undefined) ?? null;
}

/**
 * Ekip detayının başlığı: ekibin ve sprintin adı (ortak.squads,
 * ortak.sprints), kullanıcının oturumuyla. Bulunamayan null.
 */
export async function ekipDetayiBasligi(
  ekipId: number,
  sprintId: number,
): Promise<{ ekipAdi: string | null; sprintAdi: string | null }> {
  const ortak = (await sunucuIstemcisi()).schema("ortak");
  const [ekip, sprint] = await Promise.all([
    ortak.from("squads").select("name").eq("id", ekipId).maybeSingle(),
    ortak.from("sprints").select("name").eq("id", sprintId).maybeSingle(),
  ]);
  if (ekip.error) throw new Error(`Ekip okunamadı: ${ekip.error.message}`);
  if (sprint.error)
    throw new Error(`Sprint okunamadı: ${sprint.error.message}`);
  return {
    ekipAdi: ekip.data?.name ?? null,
    sprintAdi: sprint.data?.name ?? null,
  };
}

/**
 * Program ekiplerinin adları, kimlik sırasıyla (kullanıcının oturumuyla).
 * Okunamazsa boş: ekran yalnız sonucu olan ekiplerle açılır.
 */
export async function programEkipAdlari(): Promise<string[]> {
  // Oturum okumasıyla aynı anda başlar, onu beklemez; Supabase istemcisinin
  // kullandığı saat (Date.now) önceden çizilen kabuğa girmesin (lib/oturum.ts).
  await connection();
  const { data, error } = await (
    await sunucuIstemcisi()
  )
    .schema("ortak")
    .from("squads")
    .select(PROGRAM_EKIBI_KOLONLARI)
    .order("id");
  if (error) {
    console.error("[degerlendirme-360] ekipler okunamadı", {
      mesaj: error.message,
    });
    return [];
  }
  return programEkipleri(data).map((e) => e.name);
}

/** E5-T11: açık uçlu ve puanlanmayan soruların cevapları (dv#280). */
const CEVAP_KOLONLARI =
  "participant_id, iteration_id, section, position, question_text, baseline_answers, end_answers, baseline_result_status, end_result_status";

/**
 * Bir katılımcının bir iterasyondaki envanter cevapları (service_role).
 * Yalnız acik-uclu.ts'ten, erişim kaydı yazıldıktan sonra çağrılır.
 */
export async function acikUcluSatirlariniOku(
  kisiId: string,
  iterasyonId: number,
): Promise<unknown[]> {
  const { data, error } = await deg360()
    .from("pizle_360_envanter_cevap_degisimi_v1")
    .select(CEVAP_KOLONLARI)
    .eq("participant_id", kisiId)
    .eq("iteration_id", iterasyonId);
  if (error) throw new Error(`Envanter cevapları okunamadı: ${error.message}`);
  return data ?? [];
}
