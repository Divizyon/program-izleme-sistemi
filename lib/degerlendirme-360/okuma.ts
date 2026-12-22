import { z } from "zod";

import {
  dogrula,
  HATA_KODLARI,
  kimlik,
  zorunluMetin,
  type DogrulamaHatasi,
  type HataKodu,
} from "@/lib/dogrulama";
import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import {
  loguDene,
  okumaHatasiKaydi,
  type OkumaHatasiKaydi,
} from "@/lib/okuma-logu";

/** import_log.source; lib/supabase/degerlendirme-360-deposu.ts'teki kaynakla aynı (sunucu log'unda görünür). */
const DEGERLENDIRME_LOG_KAYNAGI = "degerlendirme";
import {
  EKRANLAR,
  erisimDurumu,
  kisiselVeriyiGorebilir,
  type Oturum,
} from "@/lib/yetki";

import { akranEsigiAltinda, akranlariSay, esigiUygula } from "./akran-esigi";
import {
  donemSecenekleri,
  sonYayimlanan,
  type DonemSecenegi,
  type SonYayimlanan,
} from "./donem-secimi";
import {
  metinler as metinSatirlari,
  metinSemasi,
  ozFarkiSemasi,
  ozFarklari as ozFarkiSatirlari,
  rolSeviyeleri as rolSeviyeSatirlari,
  turSemasi,
  yetkinlikPuanlari,
  yetkinlikPuanlariSemasi,
  type Adlar,
  type MetinSatiri,
  type OzFarkiSatiri,
  type RolSeviyeSatiri,
  type YetkinlikPuani,
} from "./ek-gorunumler";
import {
  karsilastirmaGirdisiKur,
  type KarsilastirmaVerisi,
} from "./karsilastirma-girdisi";
import {
  donemSonuclari,
  sonucBloklariniKur,
  type DonemSonucBloklari,
  type DonemSonuclari,
} from "./donem-sonuclari";
import {
  envanterFarkiSemasi,
  type EnvanterFarkiSatiri,
  type EnvanterVerisi,
  envanterVerisiniKur,
  type HamEnvanter,
} from "@/lib/envanter-ilerlemesi";
import {
  seviyeSonuclarinaCevir,
  sonucSatirindan,
  type AdaptorSatiri,
  type AdaptorSonucu,
} from "./seviye-adaptoru";

// 360° okuma sorgusu (T-3.3, US-3). 360° verisi Program İzleme'ye kopyalanmaz:
// ekran açılınca ve "Yenile"de deg360.pizle_360_v1 (sonuçlar),
// pizle_360_iliski_v1 (kim kimi değerlendirdi) ve pizle_360_seviye_v1
// (dönemin seviye listesi) okunur. Sözleşme: divizyon-veri#15.
//
// Bu dosya saf mantıktır: yetki, doğrulama, süzme ve kayıtların (eşleşmeyen,
// erişim, aktarım log'u) sırası burada. Veritabanı işleri lib/supabase/degerlendirme-360-deposu.ts'te
// (server-only, service_role).

/** Dönem kaynakları (deg360.period_source). Başka değer E04 alır. */
export const DONEM_KAYNAKLARI = {
  system: "Sistem",
  baseline_inventory: "Başlangıç envanteri",
  peer_import: "Aktarılan akran değerlendirmesi",
} as const;

export type DonemKaynagi = keyof typeof DONEM_KAYNAKLARI;

const DONEM_KAYNAGI_DEGERLERI = Object.keys(DONEM_KAYNAKLARI) as [
  DonemKaynagi,
  ...DonemKaynagi[],
];

/** Değerlendirici türleri (deg360.rater_type); altısı da ilişki görünümünde. */
export const DEGERLENDIRICI_TURLERI: Readonly<Record<string, string>> = {
  self: "Kendisi",
  teammate: "Ekip arkadaşı",
  mentor: "Mentor",
  program_team: "Program yürütücüsü",
  member_to_mentor: "Üyeden mentora",
  member_to_program_team: "Üyeden program yürütücüsüne",
};

/**
 * Kişi puanları (US-3, PO 7 Aralık): pizle_360_v1'in indicator = 'score'
 * satırında, dönem × katılımcı başına bir satır (divizyon-veri#137). 360'ın
 * verdiği değer gösterilir; burada yuvarlanmaz, birleştirilmez. Dokuzuncu puan
 * (yetkinlik bazlı, competency_score) kişinin seviye satırında gelir.
 */
export const PUANLAR = {
  self_score: "Öz",
  teammate_score: "Akran",
  mentor_score: "Mentor",
  program_team_score: "Program yürütücüsü",
  baseline_inventory_score: "Başlangıç envanteri",
  end_inventory_score: "Bitiş envanteri",
  technical_score: "Teknik",
  overall_score: "Genel",
} as const;

export type PuanAlani = keyof typeof PUANLAR;

export const PUAN_ALANLARI = Object.keys(PUANLAR) as PuanAlani[];

/** Ortak listede adı ve soyadı boş kişinin gösterimi. */
export const ADI_GIRILMEMIS = "Adı girilmemiş kişi";

/**
 * Görünen dönem: yalnızca yayımlanmış (K1, PO). Görünüm onaylanmış ama
 * yayımlanmamış dönemi de verir; burada süzülür.
 */
export const GORUNEN_SONUC_DURUMU = "published";

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);
/** 360'ta başlığı girilmemiş ve sprint adı bilinmeyen dönem. */
const ADSIZ_DONEM = "Adsız dönem";

const secimli = <T extends z.ZodType>(sema: T) =>
  z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    sema.optional(),
  );
const eksikYaDa = (kod: HataKodu) => (s: { input?: unknown }) =>
  s.input === undefined ? "E01" : kod;

const donemKaynagi = () =>
  zorunlu(z.enum(DONEM_KAYNAGI_DEGERLERI, { error: eksikYaDa("E04") }));
const sayi = () => z.number({ error: eksikYaDa("E02") });
/** Boş olabilen puan; sayı değilse E02 (biçimi hatalı puan). */
const puan = () => secimli(sayi());

/** pizle_360_v1'in bir satırı (ekranın kullandığı kolonlar). */
const sonucSemasi = z.object({
  period_id: zorunlu(kimlik()),
  period_title: secimli(z.string()),
  period_source: donemKaynagi(),
  result_status: zorunlu(zorunluMetin()),
  team_id: zorunlu(sayi()),
  team_name: zorunlu(zorunluMetin()),
  participant_id: secimli(kimlik()),
  // T-3.4 adaptörü için (seviye-adaptoru.ts).
  sprint_id: secimli(z.union([z.number(), z.string()])),
  competency_id: secimli(z.union([z.number(), z.string()])),
  competency_type: secimli(z.string()),
  competency_name: secimli(z.string()),
  indicator: zorunlu(zorunluMetin()),
  level_label: secimli(z.string()),
  level_rank: secimli(sayi()),
  source_updated_at: zorunlu(zorunluMetin()),
  self_score: puan(),
  teammate_score: puan(),
  mentor_score: puan(),
  program_team_score: puan(),
  baseline_inventory_score: puan(),
  end_inventory_score: puan(),
  technical_score: puan(),
  competency_score: puan(),
  overall_score: puan(),
  technical_area: secimli(z.string()),
  // dv#203 (Rev. 18): değerlendirici rolü ('combined'), yetkinlik tanımının
  // parmak izi, envanter farkı ve ekip satırında yetkinlik ortalaması.
  rater_role: secimli(z.string()),
  competency_definition_key: secimli(z.string()),
  baseline_gap: puan(),
  team_competency_score: puan(),
});

/** pizle_360_iliski_v1'in bir satırı. */
const iliskiSemasi = z.object({
  period_id: zorunlu(kimlik()),
  period_source: donemKaynagi(),
  rater_id: zorunlu(kimlik()),
  ratee_id: zorunlu(kimlik()),
  rater_type: zorunlu(zorunluMetin()),
  // dv#203: ortalama ve yetkinlik puanları (kim kime; eşik yok, PO 20:37).
  average_score: puan(),
  competency_scores: yetkinlikPuanlariSemasi,
});

/** pizle_360_seviye_v1'in bir satırı. */
const seviyeSemasi = z.object({
  period_id: zorunlu(kimlik()),
  level_label: zorunlu(zorunluMetin()),
  level_rank: zorunlu(sayi()),
  // dv#203: boş = rolsüz (birleşik) liste.
  rater_type: secimli(z.string()),
});

/**
 * pizle_360_donem_v1'in bir satırı (dönem × ekip). Dönem listesi için yayım
 * tarihi ve sprintin tarih aralığı (E5-T01); genel dönem puanına dayalı ekip
 * ortalaması ve sayısı (E5-T02).
 */
const donemBilgisiSemasi = z.object({
  period_id: zorunlu(kimlik()),
  sprint_id: secimli(z.union([z.number(), z.string()])),
  published_at: secimli(zorunluMetin()),
  sprint_starts_on: secimli(zorunluMetin()),
  sprint_ends_on: secimli(zorunluMetin()),
  // E5-T02: genel dönem puanına dayalı ekip ortalaması (period_results).
  team_name: secimli(z.string()),
  sprint_average_score: puan(),
  scored_count: secimli(sayi()),
});

type SonucSatiri = z.infer<typeof sonucSemasi>;
type IliskiSatiri = z.infer<typeof iliskiSemasi>;

/** Görünümlerden gelen ham satırlar. */
export interface HamVeri {
  sonuclar: readonly unknown[];
  iliskiler: readonly unknown[];
  seviyeler: readonly unknown[];
  /** dv#203: pizle_360_tur_v1, pizle_360_metin_v1, pizle_360_oz_farki_v1. */
  turler?: readonly unknown[];
  metinler?: readonly unknown[];
  ozFarklari?: readonly unknown[];
  /** pizle_360_donem_v1: yayım tarihi, sprint tarihleri (E5-T01), ekip genel ortalaması (E5-T02). */
  donemler?: readonly unknown[];
}

export type Gorunum =
  "sonuc" | "iliski" | "seviye" | "tur" | "metin" | "ozFarki" | "donem";

/** Hata raporunda bir satır: hangi görünümün kaçıncı kaydı, hangi alan. */
export interface OkumaHatasi extends DogrulamaHatasi {
  gorunum: Gorunum;
  /** Görünümdeki sırası (1'den başlar). */
  sira: number;
}

/** Ortak kişi listesindeki durum (ortak.users). */
export interface Kisi {
  ad: string;
  aktif: boolean;
}

/**
 * izleme.record_unmatched'e yazılacak kayıt (kaynak: degerlendirme).
 * Kişi bazında: kaynak kimliği "dönem:kişi". Değerler unmatched_records
 * kısıtlarından (divizyon-veri): field participant · team · sprint, reason
 * no_match · multiple_candidates. Ortak listede olmayan ya da pasif kişi
 * "no_match" olur.
 */
export interface EslesmeyenKayit {
  kaynakKayitKimligi: string;
  alan: "participant";
  neden: "no_match";
}

/** izleme.unmatched_records'ta bir kaydın anahtarı (kaynak: degerlendirme). */
export type EslesmeyenAnahtari = Pick<
  EslesmeyenKayit,
  "kaynakKayitKimligi" | "alan"
>;

/** izleme.import_log'a yazılacak satır (kaynak: degerlendirme). */
export interface AktarimLogu {
  baslangic: Date;
  bitis: Date;
  sonuc: "success" | "partial" | "failed";
  islenen: number;
  reddedilen: number;
  /** Satır hataları; başarısız okumada nedeni (T-13.1). */
  hatalar: readonly (
    | {
        gorunum: Gorunum;
        sira: number;
        alan: string;
        kod: string;
      }
    | OkumaHatasiKaydi
  )[];
}

export interface SeviyeSatiri {
  ekip: string;
  /** E5-T03: katılımcının kimliği; ekip düzeyi satırda null. */
  katilimciId: string | null;
  /** Ekip düzeyi satırda null. */
  katilimci: string | null;
  yetkinlik: string;
  seviye: string;
  /** Seviyenin dönem listesindeki sırası (1 = en düşük). */
  sira: number | null;
  /** Yetkinlik bazlı puan (competency_score); ekip satırında ve 360 vermezse null. */
  puan: number | null;
  /** Ekip satırında yetkinlik bazında ekip ortalaması (team_competency_score); 360'ın verdiği gibi. */
  ekipPuani: number | null;
}

/** Kişinin dönemdeki puanları (indicator = 'score'). */
export interface KisiPuanSatiri {
  /** E5-T03: katılımcı detayında süzmek için. */
  katilimciId: string;
  ekip: string;
  katilimci: string;
  /** 360 vermezse null. */
  teknikAlan: string | null;
  /** 360 vermezse null (ör. akran eşiğinin altında akran ve genel puan). */
  puanlar: Record<PuanAlani, number | null>;
  /** Akran sayısı 3'ün altında: akran ve genel puan boş (akran-esigi.ts). */
  akranEsigiAltinda: boolean;
  /** Genel − başlangıç envanteri (baseline_gap); 360 vermezse ya da eşik altında boş. */
  envanterFarki: number | null;
}

export interface DonemGorunumu {
  donemId: string;
  baslik: string;
  kaynak: DonemKaynagi;
  /** E5-T01: dönemin sprinti (ortak.sprints.id); aktarılan eski dönemde null. */
  sprintId: string | null;
  /** Sprintin adı (ortak.sprints); bilinmiyorsa null. */
  sprintAdi: string | null;
  /** Sprintin ilk ve son günü (pizle_360_donem_v1); bilinmiyorsa null. */
  sprintBaslangic: string | null;
  sprintBitis: string | null;
  /** Son yayım zamanı (ISO, pizle_360_donem_v1.published_at); yoksa null. */
  yayimTarihi: string | null;
  /** Dönemin en son güncellenen sonucunun zamanı (ISO). */
  guncellenme: string;
  ekipSeviyeleri: SeviyeSatiri[];
  /** Kişi düzeyi yetkisi yoksa boş. */
  kisiSeviyeleri: SeviyeSatiri[];
  /** Kişi düzeyi yetkisi yoksa boş. */
  kisiPuanlari: KisiPuanSatiri[];
  /** Değerlendirici rolüne göre puan ve seviye (pizle_360_tur_v1); kişi düzeyi. */
  rolSeviyeleri: RolSeviyeSatiri[];
  /** Öz değerlendirme farkı, kör nokta / gizli güç; kişi düzeyi. */
  ozFarklari: OzFarkiSatiri[];
  /** Açık uçlu metinler; yalnızca Direktörlük, diğer rollerde boş. */
  metinler: MetinSatiri[];
}

export interface IliskiGorunumu {
  /** E5-T01: seçili döneme göre süzmek için. */
  donemId: string;
  donem: string;
  /** Verdiği puanları süzmek için; yalnız Direktörlükte (iliskiler null değilse). */
  degerlendirenId: string;
  degerlendiren: string;
  /** E5-T03: katılımcı detayında süzmek için (değerlendirilenin kimliği). */
  degerlendirilenId: string;
  degerlendirilen: string;
  /** deg360.rater_type; sıralama için. */
  turKodu: string;
  tur: string;
  /** Değerlendirmenin ortalaması; eşik yok (PO 20:37). */
  ortalama: number | null;
  yetkinlikPuanlari: YetkinlikPuani[];
}

export interface Degerlendirme360Verisi {
  donemler: DonemGorunumu[];
  /** E5-T01: dönem seçicinin seçenekleri, en yeni üstte (donem-secimi.ts). */
  donemSecenekleri: DonemSecenegi[];
  /**
   * E5-T02: dönem seçeneğinin anahtarı → program ve ekip sonuçları. Sunucuda
   * hesaplanır; istemciye yalnız sonuç gider: türe göre program değerleri,
   * ekipte yalnız 360'ın hazır değerleri. Ekip × tür birikimleri ve ekip içi
   * katılımcı toplamları gitmez (1–2 kişilik ekipte kişinin puanını açar; K11).
   */
  programEkipSonuclari: Record<string, DonemSonuclari>;
  /**
   * E5-T04: iki dönem karşılaştırmasının girdisi (katılımcı × yetkinlik
   * puanları, 360'ın ekip ortalamaları). Kişi düzeyi yetkisi yoksa null:
   * katılımcı puanı istemciye gitmez.
   */
  karsilastirma: KarsilastirmaVerisi | null;
  /** Son yayımlanan dönem ve yayım tarihi; yayımlanmış dönem yoksa null. */
  sonYayimlanan: SonYayimlanan | null;
  /** Yalnızca Direktörlük; diğer rollerde null (gösterilmez). */
  iliskiler: IliskiGorunumu[] | null;
  kisiDuzeyiGosteriliyor: boolean;
  /**
   * Sprintler arası seviye karşılaştırmasının (T-3.4) girdisi; kişi düzeyi
   * yetkisi yoksa null. Rol ya da tanım 360'tan gelmezse "bekleniyor".
   */
  seviyeKarsilastirmasi: AdaptorSonucu | null;
  /**
   * E5-T05: envanter ilerlemesi; kişi düzeyi yetkisi yoksa ya da bağımlılık
   * verilmemişse null, okunamadıysa "hata" (yalnız o bölüm hata gösterir).
   */
  envanter: EnvanterVerisi | "hata" | null;
  hatalar: OkumaHatasi[];
  eslesmeyenSayisi: number;
  /** ISO zaman damgası. */
  okunduguAn: string;
}

export type OkumaSonucu =
  | {
      durum: 200;
      veri: Degerlendirme360Verisi;
      /**
       * E5-T07: yetkinlik adı → kimlik (360 sonuç satırlarından). İşaretleme
       * yetkinliği adla alır, eşikler kimlikle saklanır; ikisini bu bağlar.
       */
      yetkinlikKimlikleri: ReadonlyMap<string, string>;
    }
  /**
   * 401 oturum yok · 403 rol ya da izin yetmiyor · 502 görünümler ya da kişi
   * listesi okunamadı · 503 erişim kaydı yazılamadı (veri gösterilmez)
   */
  | { durum: 401 | 403 | 502 | 503 };

/** "Yenile"nin istemciye döndürdüğü sonuç: işaretleme girdisi olmadan. */
export type YenilemeSonucu =
  | { durum: 200; veri: Degerlendirme360Verisi }
  | { durum: Exclude<OkumaSonucu["durum"], 200> };

/** Kullanıcının oturumuyla ortak.has_permission sonuçları. */
export interface Izinler {
  /** Ekip düzeyi sonuçlar. Yoksa ekran açılmaz. */
  sonucOkur: boolean;
  /** Kişi düzeyi sonuçlar. */
  kisiOkur: boolean;
  /** Kim kimi değerlendirdi. */
  iliskiOkur: boolean;
}

export interface OkumaBagimliliklari {
  /** Üç görünümü service_role ile okur (server-only). */
  oku(): Promise<HamVeri>;
  /**
   * E5-T01: sprint adları (ortak.sprints, kullanıcının oturumuyla).
   * Verilmezse ya da okunamazsa dönem başlığı kullanılır.
   */
  sprintAdlari?(
    kimlikler: readonly string[],
  ): Promise<ReadonlyMap<string, string>>;
  /**
   * E5-T05: envanter farkı görünümü (service_role) ve iterasyonlar (oturumla).
   * Verilmezse envanter bölümü gösterilmez.
   */
  envanter?(): Promise<HamEnvanter>;
  /** Kişilerin ortak.users'taki adı ve aktifliği. Listede olmayan dönmez. */
  kisiler(kimlikler: readonly string[]): Promise<ReadonlyMap<string, Kisi>>;
  izinler(): Promise<Izinler>;
  eslesmeyenleriYaz(kayitlar: readonly EslesmeyenKayit[]): Promise<void>;
  /** 360°'ın açık (status = unmatched) eşleşmeyen kayıtları. */
  acikEslesmeyenler(): Promise<readonly EslesmeyenAnahtari[]>;
  /** Bu okumada eşleşen kayıtları izleme.mark_unmatched_matched ile kapatır. */
  eslesenleriIsaretle(kayitlar: readonly EslesmeyenAnahtari[]): Promise<void>;
  logYaz(log: AktarimLogu): Promise<void>;
  erisimDeposu: TopluErisimKaydiDeposu;
}

export interface OkumaGirdisi extends OkumaBagimliliklari {
  oturum: Oturum;
  simdi?: () => Date;
}

interface Sirali<T> {
  veri: T;
  sira: number;
}

/**
 * Ham satırları doğrular. Eksik alan E01, biçim hatası E02, üç değer dışındaki
 * dönem kaynağı ve dönemin seviye listesinde olmayan seviye E04 alır. Hatalı
 * satır atlanır; diğerleri döner.
 */
export function satirlariDogrula(ham: HamVeri): {
  sonuclar: Sirali<SonucSatiri>[];
  iliskiler: Sirali<IliskiSatiri>[];
  turler: Sirali<z.infer<typeof turSemasi>>[];
  metinler: Sirali<z.infer<typeof metinSemasi>>[];
  ozFarklari: Sirali<z.infer<typeof ozFarkiSemasi>>[];
  donemBilgileri: Sirali<z.infer<typeof donemBilgisiSemasi>>[];
  hatalar: OkumaHatasi[];
} {
  const hatalar: OkumaHatasi[] = [];
  function gecerli<T>(
    gorunum: Gorunum,
    satirlar: readonly unknown[],
    sema: z.ZodType<T>,
  ): Sirali<T>[] {
    return satirlar.flatMap((satir, i) => {
      const sonuc = dogrula(sema, satir);
      if (sonuc.basarili) return [{ veri: sonuc.veri, sira: i + 1 }];
      for (const h of sonuc.hatalar) {
        hatalar.push({ ...h, gorunum, sira: i + 1 });
      }
      return [];
    });
  }

  const donemSeviyeleri = new Map<string, Set<string>>();
  for (const { veri } of gecerli("seviye", ham.seviyeler, seviyeSemasi)) {
    const liste = donemSeviyeleri.get(veri.period_id) ?? new Set<string>();
    liste.add(veri.level_label);
    donemSeviyeleri.set(veri.period_id, liste);
  }

  const sonuclar = gecerli("sonuc", ham.sonuclar, sonucSemasi).filter(
    ({ veri, sira }) => {
      if (veri.indicator !== "level") return true;
      if (veri.level_label === undefined) {
        hatalar.push(hata("sonuc", sira, "level_label", "E01"));
        return false;
      }
      if (!donemSeviyeleri.get(veri.period_id)?.has(veri.level_label)) {
        hatalar.push(hata("sonuc", sira, "level_label", "E04"));
        return false;
      }
      return true;
    },
  );
  const iliskiler = gecerli("iliski", ham.iliskiler, iliskiSemasi);
  const turler = gecerli("tur", ham.turler ?? [], turSemasi);
  const metinler = gecerli("metin", ham.metinler ?? [], metinSemasi);
  const ozFarklari = gecerli("ozFarki", ham.ozFarklari ?? [], ozFarkiSemasi);
  const donemBilgileri = gecerli(
    "donem",
    ham.donemler ?? [],
    donemBilgisiSemasi,
  );
  return {
    sonuclar,
    iliskiler,
    turler,
    metinler,
    ozFarklari,
    donemBilgileri,
    hatalar: hatalar.sort(siraya),
  };
}

function hata(
  gorunum: Gorunum,
  sira: number,
  alan: string,
  kod: HataKodu,
): OkumaHatasi {
  return { gorunum, sira, alan, kod, mesaj: HATA_KODLARI[kod] };
}

const GORUNUM_SIRASI: Record<Gorunum, number> = {
  seviye: 0,
  sonuc: 1,
  iliski: 2,
  tur: 3,
  ozFarki: 4,
  metin: 5,
  donem: 6,
};

function siraya(a: OkumaHatasi, b: OkumaHatasi): number {
  return (
    GORUNUM_SIRASI[a.gorunum] - GORUNUM_SIRASI[b.gorunum] || a.sira - b.sira
  );
}

function kisiSorunu(kisi: Kisi | undefined): string | null {
  if (!kisi) return "Ortak kişi listesinde yok";
  if (!kisi.aktif) return "Ortak kişi listesinde pasif";
  return null;
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

function seviyeSirasi(a: SeviyeSatiri, b: SeviyeSatiri): number {
  return (
    tr(a.ekip, b.ekip) ||
    tr(a.katilimci ?? "", b.katilimci ?? "") ||
    tr(a.yetkinlik, b.yetkinlik)
  );
}

/**
 * Ekranın açılışı ve "Yenile" (T-3.3). Sıra:
 *   1. Rol (Kural 2) ve izin (ortak.has_permission) kontrolü; yetkisi olmayan
 *      görünüm okumaz.
 *   2. Görünümler okunur; okunamazsa log'a "failed" yazılır, 502 döner.
 *   3. Satırlar doğrulanır; yalnızca yayımlanmış dönemler kalır. Seviye ve
 *      kişi puanı satırları gösterilir; biçimi hatalı puanın satırı E02 alır,
 *      diğer satırlar gösterilir. Tamamlanma oranı satırları gösterilmez (K3:
 *      oran gösterilmez; durum düzeyi K7'de).
 *   4. Kişiler ortak.users'ta aranır; olmayan ya da pasif kişinin kaydı
 *      gösterilmez, eşleşmeyen kayıtlara yazılır. Daha önce eşleşmeyen yazılıp
 *      bu okumada kişisi bulunan kayıt matched olur.
 *   5. Kişi düzeyi sonuçlar yalnızca kişisel veriyi görebilen ve izni olan
 *      role, kim kimi değerlendirdi yalnızca Direktörlüğe gider.
 *   6. Gösterilen her kişi için erişim kaydı (Kural 5); yazılamazsa 503.
 *   7. Her okuma aktarım log'una bir satır yazar.
 */
export async function degerlendirmeyiOku(
  girdi: OkumaGirdisi,
): Promise<OkumaSonucu> {
  const { oturum, simdi = () => new Date() } = girdi;
  const erisim = erisimDurumu(oturum, EKRANLAR.degerlendirme_360.adres);
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200) return { durum: 403 };

  let izinler: Izinler;
  try {
    izinler = await girdi.izinler();
  } catch {
    return { durum: 403 };
  }
  if (!izinler.sonucOkur) return { durum: 403 };
  const kisiDuzeyi = kisiselVeriyiGorebilir(oturum.rol) && izinler.kisiOkur;
  const iliskiDuzeyi = oturum.rol === "direktor" && izinler.iliskiOkur;

  const baslangic = simdi();
  // Log yazılamaması ekranı durdurmaz; yazım yanıttan sonra (Performans 2).
  // Bitiş okuma bitince alınır.
  const logYaz = (log: Omit<AktarimLogu, "baslangic" | "bitis">) => {
    const satir = { ...log, baslangic, bitis: simdi() };
    return loguDene(DEGERLENDIRME_LOG_KAYNAGI, () => girdi.logYaz(satir));
  };

  // E5-T05: envanter okuması görünümleri beklemez (Performans 4); hatası
  // yalnız envanter bölümünü etkiler. Kişi düzeyi izni yoksa okunmaz.
  const envanterSozu: Promise<HamEnvanter | "hata" | null> =
    kisiDuzeyi && girdi.envanter
      ? girdi.envanter().catch(() => "hata" as const)
      : Promise.resolve(null);

  let ham: HamVeri;
  try {
    ham = await girdi.oku();
  } catch (hata) {
    await logYaz({
      sonuc: "failed",
      islenen: 0,
      reddedilen: 0,
      hatalar: [okumaHatasiKaydi("okuma", hata)],
    });
    return { durum: 502 };
  }
  const islenen =
    ham.sonuclar.length +
    ham.iliskiler.length +
    ham.seviyeler.length +
    (ham.turler?.length ?? 0) +
    (ham.metinler?.length ?? 0) +
    (ham.ozFarklari?.length ?? 0) +
    (ham.donemler?.length ?? 0);

  const dogrulanmis = satirlariDogrula(ham);
  const sonuclar = dogrulanmis.sonuclar.filter(
    ({ veri }) => veri.result_status === GORUNEN_SONUC_DURUMU,
  );
  // İlişki görünümünde sonuç durumu yok; yayımlanmış dönem sonuç
  // görünümünden alınır. Bilinen sınır: yayımlanmış ama hiç sonuç satırı
  // olmayan dönemin ilişkileri görünmez. result_status ilişki görünümüne
  // eklenince (360'tan istendi) doğrudan ondan süzülecek.
  const yayimlanan = new Set(sonuclar.map(({ veri }) => veri.period_id));
  const iliskiler = dogrulanmis.iliskiler.filter(({ veri }) =>
    yayimlanan.has(veri.period_id),
  );
  const turler = dogrulanmis.turler.filter(({ veri }) =>
    yayimlanan.has(veri.period_id),
  );
  const metinler = dogrulanmis.metinler.filter(({ veri }) =>
    yayimlanan.has(veri.period_id),
  );
  const ozFarklari = dogrulanmis.ozFarklari.filter(({ veri }) =>
    yayimlanan.has(veri.period_id),
  );
  // Açık uçlu metinler yalnızca Direktörlüğe (T-3.3).
  const metinDuzeyi = kisiDuzeyi && oturum.rol === "direktor";

  const hamEnvanter = await envanterSozu;
  const envanterSatirlari: EnvanterFarkiSatiri[] = [];
  if (hamEnvanter !== null && hamEnvanter !== "hata") {
    for (const ham of hamEnvanter.satirlar ?? []) {
      const dogru = envanterFarkiSemasi.safeParse(ham);
      if (dogru.success) envanterSatirlari.push(dogru.data);
    }
  }

  const kimlikler = new Set<string>();
  for (const s of envanterSatirlari) kimlikler.add(s.participant_id);
  for (const { veri } of sonuclar) {
    if (veri.participant_id) kimlikler.add(veri.participant_id);
  }
  for (const { veri } of iliskiler) {
    kimlikler.add(veri.rater_id);
    kimlikler.add(veri.ratee_id);
  }
  if (kisiDuzeyi) {
    for (const { veri } of turler) kimlikler.add(veri.participant_id);
    for (const { veri } of ozFarklari) kimlikler.add(veri.participant_id);
  }
  if (metinDuzeyi) {
    for (const { veri } of metinler) kimlikler.add(veri.ratee_id);
  }

  let kisiler: ReadonlyMap<string, Kisi>;
  try {
    kisiler = await girdi.kisiler([...kimlikler]);
  } catch (hata) {
    await logYaz({
      sonuc: "failed",
      islenen,
      reddedilen: 0,
      hatalar: [okumaHatasiKaydi("kisiler", hata)],
    });
    return { durum: 502 };
  }

  const eslesmeyen = new Map<string, EslesmeyenKayit>();
  // Bu okumada kişisi bulunan kayıtlar; daha önce eşleşmeyen yazıldıysa
  // kapatılır.
  const bulunan = new Set<string>();
  const reddedilen = new Set(
    dogrulanmis.hatalar.map((h) => `${h.gorunum}:${h.sira}`),
  );
  const eslesmeyenEkle = (
    gorunum: Gorunum,
    sira: number,
    donemId: string,
    kisiId: string,
  ): boolean => {
    const kayit: EslesmeyenAnahtari = {
      kaynakKayitKimligi: `${donemId}:${kisiId}`,
      alan: "participant",
    };
    if (!kisiSorunu(kisiler.get(kisiId))) {
      bulunan.add(anahtar(kayit));
      return false;
    }
    eslesmeyen.set(anahtar(kayit), { ...kayit, neden: "no_match" });
    reddedilen.add(`${gorunum}:${sira}`);
    return true;
  };

  const eslesenSonuclar = sonuclar.filter(
    ({ veri, sira }) =>
      !veri.participant_id ||
      !eslesmeyenEkle("sonuc", sira, veri.period_id, veri.participant_id),
  );
  const eslesenIliskiler = iliskiler.filter(({ veri, sira }) => {
    const degerlendiren = eslesmeyenEkle(
      "iliski",
      sira,
      veri.period_id,
      veri.rater_id,
    );
    const degerlendirilen = eslesmeyenEkle(
      "iliski",
      sira,
      veri.period_id,
      veri.ratee_id,
    );
    return !degerlendiren && !degerlendirilen;
  });
  const eslesenTurler = kisiDuzeyi
    ? turler.filter(
        ({ veri, sira }) =>
          !eslesmeyenEkle("tur", sira, veri.period_id, veri.participant_id),
      )
    : [];
  const eslesenOzFarklari = kisiDuzeyi
    ? ozFarklari.filter(
        ({ veri, sira }) =>
          !eslesmeyenEkle("ozFarki", sira, veri.period_id, veri.participant_id),
      )
    : [];
  // Metinde yalnızca değerlendirilen gösterilir; değerlendiren adı gösterilmez
  // (akran anonimliği).
  const eslesenMetinler = metinDuzeyi
    ? metinler.filter(
        ({ veri, sira }) =>
          !eslesmeyenEkle("metin", sira, veri.period_id, veri.ratee_id),
      )
    : [];

  // Eşleşmeyen kayıt yazımları beklenmeden başlar; erişim kaydıyla aynı
  // anda yürür ve log sonucundan önce beklenir (Performans 7).
  const eslesmeyenSozu = (async () => {
    let yazildi = true;
    if (eslesmeyen.size > 0) {
      try {
        await girdi.eslesmeyenleriYaz([...eslesmeyen.values()]);
      } catch {
        yazildi = false;
      }
    }
    // Açık eşleşmeyen kayıtlar her okumada bir kez okunur; kişisi artık
    // bulunanlar matched olur ve listeden çıkar. Hata ekranı durdurmaz.
    if (bulunan.size > 0) {
      try {
        const kapanacak = (await girdi.acikEslesmeyenler()).filter((k) =>
          bulunan.has(anahtar(k)),
        );
        if (kapanacak.length > 0) await girdi.eslesenleriIsaretle(kapanacak);
      } catch {
        yazildi = false;
      }
    }
    return yazildi;
  })();

  // Ortak listede adı ve soyadı boş kişi (dev'de var): hücre boş kalmasın.
  const adi = (id: string) => {
    const kisi = kisiler.get(id);
    if (!kisi) return id;
    return kisi.ad || ADI_GIRILMEMIS;
  };
  // Akran eşiği (T-3.3, 10 Aralık 01:26): sayım 360'ın ilişki görünümünden;
  // kişi eşleşmesinden bağımsızdır.
  const akranSayimi = akranlariSay(iliskiler.map(({ veri }) => veri));
  const adaptorSatirlari: AdaptorSatiri[] = [];
  const yetkinlikAdlari = new Map<string, string>();
  for (const { veri } of sonuclar) {
    if (veri.competency_id !== undefined && veri.competency_name) {
      yetkinlikAdlari.set(String(veri.competency_id), veri.competency_name);
    }
  }
  const adlar: Adlar = {
    kisi: adi,
    yetkinlik: (id) =>
      id === undefined
        ? "Genel"
        : (yetkinlikAdlari.get(String(id)) ?? "Adsız yetkinlik"),
    rol: (tur) => DEGERLENDIRICI_TURLERI[tur] ?? tur,
  };
  const donemler = new Map<string, DonemGorunumu>();
  // 360'ta başlığı girilmemiş dönemler; sprint adı okununca o ad kullanılır.
  const basliksizDonemler = new Set<string>();
  for (const { veri } of eslesenSonuclar) {
    if (!gosterilir(veri)) continue;
    if (veri.participant_id && !kisiDuzeyi) continue;
    const donem = donemler.get(veri.period_id) ?? {
      donemId: veri.period_id,
      baslik: veri.period_title ?? ADSIZ_DONEM,
      kaynak: veri.period_source,
      sprintId: veri.sprint_id === undefined ? null : String(veri.sprint_id),
      sprintAdi: null,
      sprintBaslangic: null,
      sprintBitis: null,
      yayimTarihi: null,
      guncellenme: veri.source_updated_at,
      ekipSeviyeleri: [],
      kisiSeviyeleri: [],
      kisiPuanlari: [],
      rolSeviyeleri: [],
      ozFarklari: [],
      metinler: [],
    };
    if (veri.period_title === undefined) basliksizDonemler.add(veri.period_id);
    if (veri.source_updated_at > donem.guncellenme) {
      donem.guncellenme = veri.source_updated_at;
    }
    if (veri.indicator === "score" && veri.participant_id) {
      const altinda = akranEsigiAltinda(
        veri.period_id,
        veri.participant_id,
        akranSayimi,
        veri.teammate_score ?? null,
      );
      donem.kisiPuanlari.push({
        katilimciId: veri.participant_id,
        ekip: veri.team_name,
        katilimci: adi(veri.participant_id),
        teknikAlan: veri.technical_area ?? null,
        puanlar: esigiUygula(
          Object.fromEntries(
            PUAN_ALANLARI.map((alan) => [alan, veri[alan] ?? null]),
          ) as KisiPuanSatiri["puanlar"],
          altinda,
        ),
        akranEsigiAltinda: altinda,
        envanterFarki: altinda ? null : (veri.baseline_gap ?? null),
      });
    } else if (veri.level_label !== undefined) {
      const adaptorSatiri = sonucSatirindan(veri);
      if (adaptorSatiri && veri.participant_id) {
        adaptorSatirlari.push(adaptorSatiri);
      }
      const satir: SeviyeSatiri = {
        ekip: veri.team_name,
        katilimciId: veri.participant_id ?? null,
        katilimci: veri.participant_id ? adi(veri.participant_id) : null,
        yetkinlik: veri.competency_name ?? "Genel",
        seviye: veri.level_label,
        sira: veri.level_rank ?? null,
        puan: veri.participant_id ? (veri.competency_score ?? null) : null,
        ekipPuani: veri.participant_id
          ? null
          : (veri.team_competency_score ?? null),
      };
      (veri.participant_id ? donem.kisiSeviyeleri : donem.ekipSeviyeleri).push(
        satir,
      );
    }
    donemler.set(veri.period_id, donem);
  }
  const donemeGore = <T extends { period_id: string }>(
    satirlar: readonly Sirali<T>[],
  ) => {
    const harita = new Map<string, T[]>();
    for (const { veri } of satirlar) {
      if (!donemler.has(veri.period_id)) continue;
      const liste = harita.get(veri.period_id) ?? [];
      liste.push(veri);
      harita.set(veri.period_id, liste);
    }
    return harita;
  };
  for (const [donemId, liste] of donemeGore(eslesenTurler)) {
    donemler.get(donemId)!.rolSeviyeleri = rolSeviyeSatirlari(
      liste,
      adlar,
      akranSayimi,
    );
  }
  for (const [donemId, liste] of donemeGore(eslesenOzFarklari)) {
    donemler.get(donemId)!.ozFarklari = ozFarkiSatirlari(
      liste,
      adlar,
      akranSayimi,
    );
  }
  for (const [donemId, liste] of donemeGore(eslesenMetinler)) {
    donemler.get(donemId)!.metinler = metinSatirlari(liste, adlar, akranSayimi);
  }

  // E5-T02: program ve ekip sonuçları. Toplu değer olduğu için kişi düzeyi
  // yetkisinden bağımsız kurulur; yalnızca ortak listede eşleşen katılımcılar
  // girer (ekranda gösterilenlerle aynı kişiler). Kişi kimliği istemciye
  // gitmez; birikimler sunucuda kalır, istemciye yalnız sonuç gider.
  const sonucBloklari = sonucBloklariniKur(
    eslesenSonuclar.map(({ veri }) => veri),
    turler
      .filter(({ veri }) => !kisiSorunu(kisiler.get(veri.participant_id)))
      .map(({ veri }) => veri),
    dogrulanmis.donemBilgileri.map(({ veri }) => veri),
    akranSayimi,
    yetkinlikAdlari,
  );

  const donemListesi = [...donemler.values()]
    .map((d) => ({
      ...d,
      ekipSeviyeleri: d.ekipSeviyeleri.sort(seviyeSirasi),
      kisiSeviyeleri: d.kisiSeviyeleri.sort(seviyeSirasi),
      kisiPuanlari: d.kisiPuanlari.sort(
        (a, b) => tr(a.ekip, b.ekip) || tr(a.katilimci, b.katilimci),
      ),
    }))
    .sort((a, b) => tr(a.baslik, b.baslik) || tr(a.kaynak, b.kaynak));

  // E5-T01: sprint adları dönem listesi kurulunca istenir; erişim kaydı ve
  // log ile aynı anda yürür (Performans 4). Okunamazsa seçici dönem
  // başlığıyla çalışır.
  const sprintKimlikleri = [
    ...new Set(donemListesi.flatMap((d) => (d.sprintId ? [d.sprintId] : []))),
  ];
  const sprintAdlariSozu: Promise<ReadonlyMap<string, string>> =
    girdi.sprintAdlari && sprintKimlikleri.length > 0
      ? girdi
          .sprintAdlari(sprintKimlikleri)
          .catch(() => new Map<string, string>())
      : Promise.resolve(new Map<string, string>());
  const donemAdi = new Map(donemListesi.map((d) => [d.donemId, d.baslik]));
  const iliskiListesi = iliskiDuzeyi
    ? eslesenIliskiler
        .map(({ veri }) => ({
          donemId: veri.period_id,
          donem: donemAdi.get(veri.period_id) ?? ADSIZ_DONEM,
          degerlendirenId: veri.rater_id,
          degerlendiren: adi(veri.rater_id),
          degerlendirilenId: veri.ratee_id,
          degerlendirilen: adi(veri.ratee_id),
          turKodu: veri.rater_type,
          tur: DEGERLENDIRICI_TURLERI[veri.rater_type] ?? veri.rater_type,
          ortalama: veri.average_score ?? null,
          yetkinlikPuanlari: yetkinlikPuanlari(veri.competency_scores, adlar),
        }))
        .sort(
          (a, b) =>
            tr(a.donem, b.donem) ||
            tr(a.degerlendirilen, b.degerlendirilen) ||
            tr(a.degerlendiren, b.degerlendiren),
        )
    : null;

  const reddedilenSayisi = reddedilen.size;

  const gosterilenKisiler = new Set<string>();
  if (kisiDuzeyi) {
    for (const { veri } of eslesenSonuclar) {
      if (veri.participant_id && gosterilir(veri)) {
        gosterilenKisiler.add(veri.participant_id);
      }
    }
  }
  for (const { veri } of [...eslesenTurler, ...eslesenOzFarklari]) {
    if (donemler.has(veri.period_id))
      gosterilenKisiler.add(veri.participant_id);
  }
  for (const { veri } of eslesenMetinler) {
    if (donemler.has(veri.period_id)) gosterilenKisiler.add(veri.ratee_id);
  }
  if (iliskiDuzeyi) {
    for (const { veri } of eslesenIliskiler) {
      gosterilenKisiler.add(veri.rater_id);
      gosterilenKisiler.add(veri.ratee_id);
    }
  }
  // Kişi listesi ancak okuma ve eşleşme bitince belli olur; erişim kaydı bu
  // yüzden okumalardan önce yazılamaz. Eşleşmeyen kayıt yazımlarıyla aynı
  // anda yürür; yazılamazsa veri gösterilmez (503, Performans 7).
  const zaman = simdi();
  const kayitlar: ErisimKaydi[] = [...gosterilenKisiler].map((katilimciId) => ({
    kullaniciId: oturum.kullaniciId,
    katilimciId,
    ekran: "degerlendirme_360",
    zaman,
  }));
  const [eslesmeyenYazildi, kayitYazildi] = await Promise.all([
    eslesmeyenSozu,
    kayitlar.length === 0
      ? Promise.resolve(true)
      : girdi.erisimDeposu.ekleHepsi(kayitlar).then(
          () => true,
          () => false,
        ),
  ]);
  const logSonucu =
    reddedilenSayisi === 0 && eslesmeyenYazildi ? "success" : "partial";
  if (!kayitYazildi) {
    await logYaz({
      sonuc: logSonucu,
      islenen,
      reddedilen: reddedilenSayisi,
      hatalar: logHatalari(dogrulanmis.hatalar),
    });
    return { durum: 503 };
  }

  await logYaz({
    sonuc: logSonucu,
    islenen,
    reddedilen: reddedilenSayisi,
    hatalar: logHatalari(dogrulanmis.hatalar),
  });

  // E5-T01: dönem listesine yayım tarihi, sprint tarihleri ve sprint adı.
  // Bunlar okunamazsa sonuçlar yine gösterilir; seçici dönem başlığıyla çalışır.
  const bilgiler = new Map(
    dogrulanmis.donemBilgileri.map(({ veri }) => [veri.period_id, veri]),
  );
  const sprintAdlari = await sprintAdlariSozu;
  const zenginDonemler = donemListesi
    .map((d) => {
      const b = bilgiler.get(d.donemId);
      const sprintAdi = d.sprintId
        ? (sprintAdlari.get(d.sprintId) ?? null)
        : null;
      return {
        ...d,
        // Başlığı girilmemiş dönemde sprint adı gösterilir (QA, E5-T01).
        baslik:
          basliksizDonemler.has(d.donemId) && sprintAdi ? sprintAdi : d.baslik,
        sprintAdi,
        sprintBaslangic: b?.sprint_starts_on ?? null,
        sprintBitis: b?.sprint_ends_on ?? null,
        yayimTarihi: b?.published_at ?? null,
      };
    })
    .sort((a, b) => tr(a.baslik, b.baslik) || tr(a.kaynak, b.kaynak));
  // "Kim kimi değerlendirdi" tablosundaki dönem adı da aynı başlıktan.
  const sonDonemAdi = new Map(zenginDonemler.map((d) => [d.donemId, d.baslik]));
  const sonIliskiler =
    iliskiListesi
      ?.map((i) => ({ ...i, donem: sonDonemAdi.get(i.donemId) ?? i.donem }))
      .sort(
        (a, b) =>
          tr(a.donem, b.donem) ||
          tr(a.degerlendirilen, b.degerlendirilen) ||
          tr(a.degerlendiren, b.degerlendiren),
      ) ?? null;

  const secenekler = donemSecenekleri(zenginDonemler);
  const programEkipSonuclari = Object.fromEntries(
    secenekler.map((s) => [
      s.anahtar,
      donemSonuclari(
        s.donemIdleri
          .map((id) => sonucBloklari.get(id))
          .filter((b): b is DonemSonucBloklari => b !== undefined),
      ),
    ]),
  );

  const karsilastirma = kisiDuzeyi
    ? karsilastirmaGirdisiKur({
        sonuclar: eslesenSonuclar
          .map(({ veri }) => veri)
          .filter((v) => gosterilir(v) && donemler.has(v.period_id)),
        turler: eslesenTurler.map(({ veri }) => veri),
        secenekler,
        akranSayimi,
        kisiAdi: adi,
        yetkinlikAdi: (id) => adlar.yetkinlik(id),
      })
    : null;

  return {
    durum: 200,
    yetkinlikKimlikleri: new Map(
      [...yetkinlikAdlari].map(([kimlik, ad]) => [ad, kimlik]),
    ),
    veri: {
      donemler: zenginDonemler,
      donemSecenekleri: secenekler,
      programEkipSonuclari,
      karsilastirma,
      sonYayimlanan: sonYayimlanan(zenginDonemler),
      iliskiler: sonIliskiler,
      kisiDuzeyiGosteriliyor: kisiDuzeyi,
      seviyeKarsilastirmasi: kisiDuzeyi
        ? seviyeSonuclarinaCevir(adaptorSatirlari)
        : null,
      envanter: envanteriKur(hamEnvanter, envanterSatirlari, {
        sonuclar: sonuclar.map(({ veri }) => veri),
        kisiler,
        yetkinlikAdlari,
      }),
      hatalar: dogrulanmis.hatalar,
      eslesmeyenSayisi: eslesmeyen.size,
      okunduguAn: baslangic.toISOString(),
    },
  };
}

/**
 * Ekranda gösterilen satır: seviye satırı ya da kişinin puan satırı.
 * Tamamlanma oranı satırları gösterilmez (K3).
 */
function gosterilir(veri: SonucSatiri): boolean {
  if (veri.indicator === "level") return veri.level_label !== undefined;
  return veri.indicator === "score" && veri.participant_id !== undefined;
}

function anahtar(k: EslesmeyenAnahtari): string {
  return `${k.kaynakKayitKimligi}|${k.alan}`;
}

/** Log'a yalnız yer ve kod yazılır; değer (kişisel veri olabilir) yazılmaz. */
function logHatalari(hatalar: readonly OkumaHatasi[]): AktarimLogu["hatalar"] {
  return hatalar.map(({ gorunum, sira, alan, kod }) => ({
    gorunum,
    sira,
    alan,
    kod,
  }));
}

/**
 * E5-T05: envanter ilerlemesinin girdisini kurar. Katılımcının iterasyondaki
 * ekibi, o iterasyonun sprintlerindeki 360 sonuç satırından gelir; ortak
 * listede olmayan ya da pasif kişi gösterilmez (kisiSorunu).
 */
function envanteriKur(
  ham: HamEnvanter | "hata" | null,
  satirlar: readonly EnvanterFarkiSatiri[],
  kaynak: {
    sonuclar: readonly {
      participant_id?: string;
      team_name: string;
      sprint_id?: number | string;
    }[];
    kisiler: ReadonlyMap<string, Kisi>;
    yetkinlikAdlari: ReadonlyMap<string, string>;
  },
): EnvanterVerisi | "hata" | null {
  if (ham === null || ham === "hata") return ham;
  const sprintIterasyonu = new Map(
    ham.sprintIterasyonlari.map((s) => [s.sprintId, s.iterasyonId]),
  );
  const ekipler = new Map<string, string>();
  for (const s of kaynak.sonuclar) {
    if (!s.participant_id || s.sprint_id === undefined) continue;
    const iterasyon = sprintIterasyonu.get(String(s.sprint_id));
    if (iterasyon === undefined) continue;
    ekipler.set(`${s.participant_id}|${iterasyon}`, s.team_name);
  }
  return envanterVerisiniKur({
    satirlar: ham.satirlar === null ? null : satirlar,
    iterasyonlar: ham.iterasyonlar,
    sprintIterasyonlari: ham.sprintIterasyonlari,
    kisiAdi: (id) => {
      const kisi = kaynak.kisiler.get(id);
      if (kisi === undefined || kisiSorunu(kisi)) return null;
      return kisi.ad || ADI_GIRILMEMIS;
    },
    ekipAdi: (id, iterasyon) => ekipler.get(`${id}|${iterasyon}`) ?? null,
  });
}
