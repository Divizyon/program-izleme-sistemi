import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Json } from "@/lib/database.types";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

import type { HamEnvanter } from "@/lib/envanter-ilerlemesi";
import { sayfaliOku } from "@/lib/sayfali-oku";

import {
  EKIP_ILISKI_KOLONLARI,
  EKIP_SONUC_KOLONLARI,
  EKIP_TUR_KOLONLARI,
  type EkipUyeleriBagimliliklari,
} from "./ekip-uyeleri";
import {
  GORUNEN_SONUC_DURUMU,
  type EslesmeyenAnahtari,
  type Izinler,
  type Kisi,
  type OkumaBagimliliklari,
} from "@/lib/degerlendirme-360/okuma";

/** Görünüm dev'de henüz yoksa PostgREST'in döndürdüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

/** E5-T11: dv#280 bölüm farkı görünümünün kolonları (docs/izleme/pizle_360_envanter_gelisim_v1.md). */
const ENVANTER_KOLONLARI =
  "participant_id, iteration_id, section, section_position, baseline_score, end_score, inventory_gap, baseline_result_status, end_result_status";

/** Bir istekte sorulan kimlik sayısı; 36 karakterlik UUID'lerle URL kısa kalır. */
const PARCA = 100;

/** import_log ve unmatched_records'ta 360°'ın kaynak adı (ortak.apps kimliği). */
const KAYNAK = "degerlendirme";

/** 360°'ın eşleşmeyen kayıtlara yazdığı alanlar. */
/** 360 eşleşmeyen kayıtları kişi bazında: field "participant" (T-3.3). */
const ALANLAR = new Set<string>(["participant"]);

/**
 * Katalogdaki izin kaynakları (ortak.has_permission('izleme', kaynak, 'read')).
 * divizyon-veri 20261211000200 ile direktor'e verildi.
 */
export const IZIN_KAYNAKLARI = {
  sonuc: "degerlendirme_sonuc",
  kisi: "degerlendirme_kisi_sonuc",
  iliski: "degerlendirme_iliski",
} as const;

const SONUC_KOLONLARI =
  "period_id, period_title, period_source, result_status, team_id, team_name, participant_id, sprint_id, competency_id, competency_type, competency_name, indicator, level_label, level_rank, source_updated_at, " +
  // Puan kolonları ve teknik alan (divizyon-veri#137, 20261211027000).
  "self_score, teammate_score, mentor_score, program_team_score, baseline_inventory_score, end_inventory_score, technical_score, competency_score, overall_score, technical_area, " +
  // dv#203 (20261211074900, sözleşme Rev. 18).
  "rater_role, competency_definition_key, baseline_gap, team_competency_score";

/**
 * deg360 şeması database.types.ts'te yok (görünümler yalnızca service_role'e
 * açık, tip üretimine girmiyor). Satırlar okuma.ts'te Zod ile doğrulandığı için
 * şema burada tipsiz okunur.
 */
function deg360(): ReturnType<SupabaseClient["schema"]> {
  return (servisIstemcisi() as unknown as SupabaseClient).schema("deg360");
}

async function hepsiniOku(
  gorunum: string,
  kolonlar: string,
): Promise<unknown[]> {
  const { data, error } = await deg360().from(gorunum).select(kolonlar);
  if (error) throw new Error(`${gorunum} okunamadı: ${error.message}`);
  return data ?? [];
}

/**
 * 360° ekranının bağımlılıkları.
 *
 * - Görünümler, eşleşmeyen kayıt ve aktarım log'u service_role ile (yalnız
 *   sunucuda; AGENTS.md). Okumadan önce okuma.ts rolü ve izni kontrol eder.
 * - İzin ve kişi listesi kullanıcının oturumuyla: has_permission auth.uid()'e
 *   bakar; ortak.users oturum açan herkese açık.
 */
export const degerlendirme360Bagimliliklari: OkumaBagimliliklari = {
  async oku() {
    const [
      sonuclar,
      iliskiler,
      seviyeler,
      turler,
      metinler,
      ozFarklari,
      donemler,
    ] = await Promise.all([
      hepsiniOku("pizle_360_v1", SONUC_KOLONLARI),
      hepsiniOku(
        "pizle_360_iliski_v1",
        "period_id, period_source, rater_id, ratee_id, rater_type, average_score, competency_scores",
      ),
      hepsiniOku(
        "pizle_360_seviye_v1",
        "period_id, level_label, level_rank, rater_type",
      ),
      hepsiniOku(
        "pizle_360_tur_v1",
        "period_id, participant_id, competency_id, rater_type, score, level_label, level_rank",
      ),
      hepsiniOku(
        "pizle_360_metin_v1",
        "period_id, ratee_id, rater_type, competency_id, question_body, text_answer, peer_hidden",
      ),
      hepsiniOku(
        "pizle_360_oz_farki_v1",
        "period_id, participant_id, competency_id, self_score, peer_score, mentor_score, comparison_score, self_gap, self_gap_label, peer_rater_count, peer_hidden",
      ),
      // E5-T01: dönem listesi için yayım tarihi ve sprint tarihleri.
      // E5-T02: genel dönem puanına dayalı ekip ortalaması ve sayısı.
      hepsiniOku(
        "pizle_360_donem_v1",
        "period_id, sprint_id, published_at, sprint_starts_on, sprint_ends_on, team_name, sprint_average_score, scored_count",
      ),
    ]);
    return {
      sonuclar,
      iliskiler,
      seviyeler,
      turler,
      metinler,
      ozFarklari,
      donemler,
    };
  },

  async sprintAdlari(kimlikler) {
    const { data, error } = await (
      await sunucuIstemcisi()
    )
      .schema("ortak")
      .from("sprints")
      .select("id, name")
      .in("id", kimlikler.map(Number));
    if (error) throw new Error(`Sprintler okunamadı: ${error.message}`);
    return new Map(data.map((s) => [String(s.id), s.name]));
  },

  /**
   * E5-T05 / E5-T11: envanter bölüm farkı (service_role) ile iterasyonlar ve sprintlerin
   * iterasyonu (oturumla). Görünüm henüz yoksa satırlar null: bölüm "veri
   * yok" der, ekran kırılmaz.
   */
  async envanter(): Promise<HamEnvanter> {
    const ortak = (await sunucuIstemcisi()).schema("ortak");
    const [gorunum, iterasyonlar, sprintler] = await Promise.all([
      deg360()
        .from("pizle_360_envanter_bolum_farki_v1")
        .select(ENVANTER_KOLONLARI),
      ortak.from("iterations").select("id, name, starts_on"),
      ortak.from("sprints").select("id, iteration_id"),
    ]);
    if (iterasyonlar.error)
      throw new Error(`İterasyonlar okunamadı: ${iterasyonlar.error.message}`);
    if (sprintler.error)
      throw new Error(`Sprintler okunamadı: ${sprintler.error.message}`);
    let satirlar: unknown[] | null;
    if (gorunum.error) {
      if (!GORUNUM_YOK_KODLARI.has(gorunum.error.code))
        throw new Error(`Envanter farkı okunamadı: ${gorunum.error.message}`);
      satirlar = null;
    } else {
      satirlar = gorunum.data ?? [];
    }
    return {
      satirlar,
      iterasyonlar: iterasyonlar.data.map((i) => ({
        id: i.id,
        ad: i.name,
        baslangic: i.starts_on,
      })),
      sprintIterasyonlari: sprintler.data.map((s) => ({
        sprintId: String(s.id),
        iterasyonId: s.iteration_id,
      })),
    };
  },

  async kisiler(kimlikler) {
    const supabase = await sunucuIstemcisi();
    const kisiler = new Map<string, Kisi>();
    // Parçalar birbirini beklemez (Performans 4).
    const parcalar: (typeof kimlikler)[number][][] = [];
    for (let i = 0; i < kimlikler.length; i += PARCA)
      parcalar.push(kimlikler.slice(i, i + PARCA));
    const sonuclar = await Promise.all(
      parcalar.map((parca) =>
        supabase
          .schema("ortak")
          .from("users")
          .select("id, name, surname, is_active")
          .in("id", parca),
      ),
    );
    for (const { data, error } of sonuclar) {
      if (error) throw new Error(`Kişiler okunamadı: ${error.message}`);
      for (const u of data) {
        kisiler.set(u.id, {
          ad: `${u.name} ${u.surname}`.trim(),
          aktif: u.is_active,
        });
      }
    }
    return kisiler;
  },

  async izinler(): Promise<Izinler> {
    const supabase = await sunucuIstemcisi();
    const sor = async (kaynak: string) => {
      const { data, error } = await supabase
        .schema("ortak")
        .rpc("has_permission", {
          p_app: "izleme",
          p_resource: kaynak,
          p_action: "read",
        });
      if (error) throw new Error(`İzin okunamadı: ${error.message}`);
      return data === true;
    };
    const [sonucOkur, kisiOkur, iliskiOkur] = await Promise.all([
      sor(IZIN_KAYNAKLARI.sonuc),
      sor(IZIN_KAYNAKLARI.kisi),
      sor(IZIN_KAYNAKLARI.iliski),
    ]);
    return { sonucOkur, kisiOkur, iliskiOkur };
  },

  async eslesmeyenleriYaz(kayitlar) {
    const izleme = servisIstemcisi().schema("izleme");
    // Fonksiyon kayıt başına çağrılır (tek satırlık upsert).
    // Kayıt başına RPC; birbirini beklemez (Performans 4).
    const sonuclar = await Promise.all(
      kayitlar.map((k) =>
        izleme.rpc("record_unmatched", {
          p_source: KAYNAK,
          p_source_record_id: k.kaynakKayitKimligi,
          p_field: k.alan,
          p_reason: k.neden,
        }),
      ),
    );
    const hata = sonuclar.find((s) => s.error)?.error;
    if (hata) throw new Error(`Eşleşmeyen kayıt yazılamadı: ${hata.message}`);
  },

  async acikEslesmeyenler() {
    const { data, error } = await servisIstemcisi()
      .schema("izleme")
      .from("unmatched_records")
      .select("source_record_id, field")
      .eq("source", KAYNAK)
      .eq("status", "unmatched");
    if (error)
      throw new Error(`Eşleşmeyen kayıtlar okunamadı: ${error.message}`);
    return data.flatMap((k) =>
      ALANLAR.has(k.field)
        ? [
            {
              kaynakKayitKimligi: k.source_record_id,
              alan: k.field as EslesmeyenAnahtari["alan"],
            },
          ]
        : [],
    );
  },

  async eslesenleriIsaretle(kayitlar) {
    const izleme = servisIstemcisi().schema("izleme");
    // Kayıt başına RPC; birbirini beklemez (Performans 4).
    const sonuclar = await Promise.all(
      kayitlar.map((k) =>
        izleme.rpc("mark_unmatched_matched", {
          p_source: KAYNAK,
          p_source_record_id: k.kaynakKayitKimligi,
          p_field: k.alan,
        }),
      ),
    );
    const hata = sonuclar.find((s) => s.error)?.error;
    if (hata) throw new Error(`Eşleşen kayıt işaretlenemedi: ${hata.message}`);
  },

  async logYaz(log) {
    const { error } = await servisIstemcisi()
      .schema("izleme")
      .from("import_log")
      .insert({
        source: KAYNAK,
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

  erisimDeposu: erisimKaydiDeposu,
};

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
