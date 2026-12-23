import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  type EslesmeyenAnahtari,
  GORUNEN_SONUC_DURUMU,
  type Izinler,
  type Kisi,
  type OkumaBagimliliklari,
} from "@/lib/degerlendirme-360/okuma";
import type { HamEnvanter } from "@/lib/envanter-ilerlemesi";
import { SAYFA_BOYU, sayfaliOku } from "@/lib/sayfali-oku";
import { erisimKaydiDeposu } from "@/lib/supabase/erisim-kaydi-deposu";
import { ekranOkumasi } from "@/lib/supabase/ekran-okumasi-deposu";
import { ekranLogunuYaz } from "@/lib/supabase/ekran-logu-deposu";
import { izlemeIzniVar } from "@/lib/supabase/kabuk";
import { servisIstemcisi } from "@/lib/supabase/servis";
import { sunucuIstemcisi } from "@/lib/supabase/sunucu";

// 360° okumasının veritabanı işleri (T-3.3; A yolu A2, Selçuk 16 Aralık).
//
// features/degerlendirme-360/depo.ts'ten taşındı, kod değişmeden: 360 ekranı
// (E5-T07 paneli dahil), Program İlerlemesi'nin dikkat işaretleri (E6-T05) ve
// E7-T03 uyarısı aynı okumayı kullanır (lib/degerlendirme-360-oku.ts); lib
// bir özelliği içe aktaramadığı için bağımlılıklar burada. Kurallar ve sıra
// lib/degerlendirme-360/okuma.ts'te.
//
// Ekip detayının (E6-T04) seçili sprint okuması ve açık uçlu envanter
// cevapları yalnız o ekranlarındır; features/degerlendirme-360/depo.ts'te
// kaldı.

/** Görünüm dev'de henüz yoksa PostgREST'in döndürdüğü kodlar. */
const GORUNUM_YOK_KODLARI = new Set(["PGRST205", "PGRST106", "42P01"]);

const ENVANTER_GORUNUMU = "pizle_360_envanter_bolum_farki_v1";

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

/**
 * Bütün satırlar. Önce tek ve sırasız istek (en ucuzu); 1000 satırda
 * kesildiyse dönem dönem okunur: bütün görünümü sıralamak canlıda sorgu
 * süresini aşabilir. `sira` satırı dönem içinde tek başına belirler.
 */
async function hepsiniOku(
  gorunum: string,
  kolonlar: string,
  sira: readonly string[],
): Promise<unknown[]> {
  const { data, error } = await deg360().from(gorunum).select(kolonlar);
  if (error) throw new Error(`${gorunum} okunamadı: ${error.message}`);
  if ((data?.length ?? 0) < SAYFA_BOYU) return data ?? [];

  const donemler = await deg360()
    .from("pizle_360_donem_v1")
    .select("period_id");
  if (donemler.error)
    throw new Error(`Dönemler okunamadı: ${donemler.error.message}`);
  const parcalar = await Promise.all(
    [
      ...new Set(
        [...donemler.data, ...(data as unknown as { period_id: string }[])].map(
          (d) => d.period_id as string,
        ),
      ),
    ].map(async (donem) => {
      const { satirlar, hata } = await sayfaliOku<unknown, { message: string }>(
        (bas, son) =>
          sira
            .reduce(
              (sorgu, kolon) => sorgu.order(kolon),
              deg360().from(gorunum).select(kolonlar).eq("period_id", donem),
            )
            .range(bas, son),
      );
      if (hata) throw new Error(`${gorunum} okunamadı: ${hata.message}`);
      return satirlar;
    }),
  );
  return parcalar.flat();
}

/** Envanter bölüm farkı satırları; görünüm henüz yoksa null. */
async function envanterSatirlari(): Promise<unknown[] | null> {
  const ekran = await ekranOkumasi("degerlendirme_ekrani");
  if (ekran) return ekran[ENVANTER_GORUNUMU];
  const { data, error } = await deg360()
    .from(ENVANTER_GORUNUMU)
    .select(ENVANTER_KOLONLARI);
  if (error) {
    if (GORUNUM_YOK_KODLARI.has(error.code)) return null;
    throw new Error(`Envanter farkı okunamadı: ${error.message}`);
  }
  return data;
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
    // Tek istek (yoksa undefined ve görünümler tek tek); çizim dışında da
    // (Yenile) yedi kez değil bir kez gitsin diye önce burada okunur.
    const ekran = await ekranOkumasi("degerlendirme_ekrani");
    if (ekran)
      return {
        sonuclar: ekran.pizle_360_v1,
        iliskiler: ekran.pizle_360_iliski_v1,
        seviyeler: ekran.pizle_360_seviye_v1,
        turler: ekran.pizle_360_tur_v1,
        metinler: ekran.pizle_360_metin_v1,
        ozFarklari: ekran.pizle_360_oz_farki_v1,
        donemler: ekran.pizle_360_donem_v1,
      };
    const [
      sonuclar,
      iliskiler,
      seviyeler,
      turler,
      metinler,
      ozFarklari,
      donemler,
    ] = await Promise.all([
      hepsiniOku("pizle_360_v1", SONUC_KOLONLARI, [
        "indicator",
        "team_id",
        "participant_id",
        "competency_id",
        "rater_role",
      ]),
      hepsiniOku(
        "pizle_360_iliski_v1",
        "period_id, period_source, rater_id, ratee_id, rater_type, average_score, competency_scores",
        ["rater_id", "ratee_id", "rater_type"],
      ),
      hepsiniOku(
        "pizle_360_seviye_v1",
        "period_id, level_label, level_rank, rater_type",
        ["rater_type", "level_rank", "level_label"],
      ),
      hepsiniOku(
        "pizle_360_tur_v1",
        "period_id, participant_id, competency_id, rater_type, score, level_label, level_rank",
        ["participant_id", "competency_id", "rater_type"],
      ),
      hepsiniOku(
        "pizle_360_metin_v1",
        "period_id, ratee_id, rater_type, competency_id, question_body, text_answer, peer_hidden",
        [
          "ratee_id",
          "rater_type",
          "competency_id",
          "question_body",
          "text_answer",
        ],
      ),
      hepsiniOku(
        "pizle_360_oz_farki_v1",
        "period_id, participant_id, competency_id, self_score, peer_score, mentor_score, comparison_score, self_gap, self_gap_label, peer_rater_count, peer_hidden",
        ["participant_id", "competency_id"],
      ),
      // E5-T01: dönem listesi için yayım tarihi ve sprint tarihleri.
      // E5-T02: genel dönem puanına dayalı ekip ortalaması ve sayısı.
      hepsiniOku(
        "pizle_360_donem_v1",
        "period_id, sprint_id, published_at, sprint_starts_on, sprint_ends_on, team_name, sprint_average_score, scored_count",
        ["team_name"],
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
    const [satirlar, iterasyonlar, sprintler] = await Promise.all([
      envanterSatirlari(),
      ortak.from("iterations").select("id, name, starts_on"),
      ortak.from("sprints").select("id, iteration_id"),
    ]);
    if (iterasyonlar.error)
      throw new Error(`İterasyonlar okunamadı: ${iterasyonlar.error.message}`);
    if (sprintler.error)
      throw new Error(`Sprintler okunamadı: ${sprintler.error.message}`);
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
    const [sonucOkur, kisiOkur, iliskiOkur] = await Promise.all([
      izlemeIzniVar(IZIN_KAYNAKLARI.sonuc),
      izlemeIzniVar(IZIN_KAYNAKLARI.kisi),
      izlemeIzniVar(IZIN_KAYNAKLARI.iliski),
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

  logYaz: (log) => ekranLogunuYaz(KAYNAK, log),

  erisimDeposu: erisimKaydiDeposu,
};

/** Katılımcı listesi radarının kolonları: dönem ve yetkinlik adı, puan yok. */
const YETKINLIK_DONEMI_KOLONLARI =
  "period_id, period_title, period_source, sprint_id, participant_id, competency_id, competency_name, competency_score, source_updated_at";

/**
 * Katılımcı listesi · Genel profil: kişilerin yayımlanmış dönemlerindeki
 * yetkinlikleri ve birleşik puanları (pizle_360_v1, indicator = 'level', kişi
 * satırları). Çağıran önce kişi düzeyi izni (degerlendirme_kisi_sonuc)
 * kontrol eder.
 */
export async function yetkinlikDonemSatirlariniOku(): Promise<unknown[]> {
  const { satirlar, hata } = await sayfaliOku((bas, son) =>
    deg360()
      .from("pizle_360_v1")
      .select(YETKINLIK_DONEMI_KOLONLARI)
      .eq("result_status", GORUNEN_SONUC_DURUMU)
      .eq("indicator", "level")
      .not("participant_id", "is", null)
      .order("period_id", { ascending: true })
      .order("participant_id", { ascending: true })
      .order("competency_id", { ascending: true, nullsFirst: true })
      .range(bas, son),
  );
  if (hata) throw new Error(`pizle_360_v1 okunamadı: ${hata.message}`);
  return satirlar;
}
