import { z } from "zod";

import type { ErisimKaydi, TopluErisimKaydiDeposu } from "@/lib/erisim-kaydi";
import { dogrula, kimlik, zorunluMetin } from "@/lib/dogrulama";
import { loguDene, okumaHatasiKaydi } from "@/lib/okuma-logu";
import {
  EKRANLAR,
  erisimDurumu,
  kisiselVeriyiGorebilir,
  type Oturum,
} from "@/lib/yetki";

import {
  AKRAN_TURU,
  akranEsigiAltinda,
  akranlariSay,
  akranSayisiEsikAltinda,
  esigiUygula,
} from "@/lib/degerlendirme-360/akran-esigi";
import {
  ADI_GIRILMEMIS,
  GORUNEN_SONUC_DURUMU,
  type AktarimLogu,
  type Gorunum,
  type Izinler,
  type Kisi,
} from "@/lib/degerlendirme-360/okuma";

// Ekip detayında üyelerin 360 puanları · E6-T04 (F6.1 AC-05)
//
// Program İlerlemesi'nde bir ekip açılınca, seçili sprintin yayımlanmış 360
// döneminde o ekipte kayıtlı üyeler adıyla listelenir:
//   - Değerlendirici rolüne göre puan: öz, akran, mentor, program yürütücüsü
//     (pizle_360_v1, indicator = 'score') ve genel dönem puanı.
//   - Rol bazlı seviye: 360'ın yetkinlik × rol için hazır verdiği seviye
//     (pizle_360_tur_v1.level_label). Program İzleme seviyeyi yeniden
//     hesaplamaz. 360 seviyeyi öz, akran ve mentor için verir; program
//     yürütücüsünün rol seviyesi yoktur.
//   - Ekibin üyeleri dönem açılışındaki ekiptir: pizle_360_v1'in team_id'si
//     (sözleşme §5.1.1). Ekip ortak.squads.id ile eşlenir, ad karşılaştırılmaz.
//   - Akran eşiği 360° ekranıyla aynı (akran-esigi.ts): üçten az akranı olan
//     üyede akran ve genel dönem puanı boş, diğer puanlar görünür. Akran rol
//     seviyesi de aynı kuralla boş.
//   - Kim kime puan verdi gösterilmez. İlişki görünümü yalnızca akran sayısı
//     için okunur; değerlendirenin kimliği ekrana gitmez.
//
// Ekran kişi düzeyidir (bireysel): yalnızca Direktörlük ve kişi düzeyi 360
// izni olan görür. Gösterilen her üye için erişim kaydı yazılır; ekran değeri
// "degerlendirme_360" (360° sonuçlarıyla aynı, E5-T07 gibi; divizyon-veri'de
// değişiklik gerekmez). Kayıt yazılamazsa veri gösterilmez (503).
//
// Bu dosya saf mantıktır; veritabanı işleri depo.ts'te
// (ekipUyeleriBagimliliklari).

/** Ekranda gösterilen puan kolonları, sırasıyla. */
export const EKIP_PUANLARI = {
  self_score: "Öz",
  teammate_score: "Akran",
  mentor_score: "Mentor",
  program_team_score: "Program yürütücüsü",
  overall_score: "Genel dönem puanı",
} as const;

export type EkipPuanAlani = keyof typeof EKIP_PUANLARI;

export const EKIP_PUAN_ALANLARI = Object.keys(EKIP_PUANLARI) as EkipPuanAlani[];

/** 360'ın rol seviyesi verdiği roller (pizle_360_tur_v1.rater_type). */
export const SEVIYE_ROLLERI = {
  self: "Öz",
  teammate: "Akran",
  mentor: "Mentor",
} as const;

export type SeviyeRolu = keyof typeof SEVIYE_ROLLERI;

const SEVIYE_ROL_LISTESI = Object.keys(SEVIYE_ROLLERI) as SeviyeRolu[];

/** pizle_360_v1'den okunan kolonlar. */
export const EKIP_SONUC_KOLONLARI =
  "period_id, sprint_id, team_id, team_name, result_status, participant_id, indicator, competency_id, competency_name, source_updated_at, self_score, teammate_score, mentor_score, program_team_score, overall_score";

/** pizle_360_tur_v1'den okunan kolonlar (puan okunmaz; seviye 360'tan). */
export const EKIP_TUR_KOLONLARI =
  "period_id, participant_id, competency_id, rater_type, level_label";

/** pizle_360_iliski_v1'den okunan kolonlar: yalnızca akran sayımı için. */
export const EKIP_ILISKI_KOLONLARI =
  "period_id, rater_id, ratee_id, rater_type";

export const EKIP_DETAYI_METINLERI = {
  donemYok:
    "Bu sprint için yayımlanmış 360° sonucu yok. Sonuç yayımlanınca üyeler burada görünür.",
  uyeYok: "Bu ekibin 360° döneminde üye kaydı yok.",
  akranNotu:
    "Üçten az akranın değerlendirdiği üyenin akran puanı ve genel dönem puanı boş görünür; diğer puanları görünür.",
  seviyeNotu:
    "Rol bazlı seviye 360°'ın verdiği değerdir; Program İzleme yeniden hesaplamaz. Program yürütücüsü için rol seviyesi yoktur.",
  kimKimeNotu: "Kimin kime hangi puanı verdiği bu görünümde yer almaz.",
} as const;

// Görünüm eksik değeri null döner; null'ı "eksik" say ki E01 dönsün.
const zorunlu = <T extends z.ZodType>(sema: T) =>
  z.preprocess((d) => (d === null ? undefined : d), sema);
const secimli = <T extends z.ZodType>(sema: T) =>
  z.preprocess(
    (d) => (d === null || d === "" ? undefined : d),
    sema.optional(),
  );
const puan = () => secimli(z.number());
const kimlikMetni = () => z.union([z.number(), z.string()]).transform(String);

const sonucSemasi = z.object({
  period_id: zorunlu(kimlik()),
  sprint_id: secimli(kimlikMetni()),
  team_id: zorunlu(z.number()),
  team_name: zorunlu(zorunluMetin()),
  result_status: zorunlu(zorunluMetin()),
  participant_id: secimli(kimlik()),
  indicator: zorunlu(zorunluMetin()),
  competency_id: secimli(kimlikMetni()),
  competency_name: secimli(z.string()),
  source_updated_at: zorunlu(zorunluMetin()),
  self_score: puan(),
  teammate_score: puan(),
  mentor_score: puan(),
  program_team_score: puan(),
  overall_score: puan(),
});

const turSemasi = z.object({
  period_id: zorunlu(kimlik()),
  participant_id: zorunlu(kimlik()),
  competency_id: zorunlu(kimlikMetni()),
  rater_type: zorunlu(zorunluMetin()),
  level_label: secimli(z.string()),
});

const iliskiSemasi = z.object({
  period_id: zorunlu(kimlik()),
  rater_id: zorunlu(kimlik()),
  ratee_id: zorunlu(kimlik()),
  rater_type: zorunlu(zorunluMetin()),
});

type SonucSatiri = z.infer<typeof sonucSemasi>;
type TurSatiri = z.infer<typeof turSemasi>;

/** Görünümlerden gelen ham satırlar (sprint × ekip için süzülmüş). */
export interface EkipHamVerisi {
  /** pizle_360_v1: seçili sprint ve ekip, yayımlanmış dönemler. */
  sonuclar: readonly unknown[];
  /** pizle_360_tur_v1: bu dönemlerin, bu üyelerin satırları. */
  turler: readonly unknown[];
  /** pizle_360_iliski_v1: bu dönemlerde bu üyeleri değerlendirenler. */
  iliskiler: readonly unknown[];
}

export interface UyeYetkinlikSeviyesi {
  yetkinlikId: string;
  yetkinlik: string;
  /** 360 vermezse ya da akran eşiği altındaysa null. */
  seviyeler: Record<SeviyeRolu, string | null>;
}

export interface EkipUyesi360 {
  katilimciId: string;
  ad: string;
  /** 360 vermezse null; akran eşiği altında akran ve genel null. */
  puanlar: Record<EkipPuanAlani, number | null>;
  akranEsigiAltinda: boolean;
  /** Yetkinlik adına göre sıralı. */
  yetkinlikler: UyeYetkinlikSeviyesi[];
}

export interface EkipUyeleriVerisi {
  /** Yayımlanmış dönem varsa true. */
  donemVar: boolean;
  /** Ada göre (Türkçe) sıralı. */
  uyeler: EkipUyesi360[];
  /** Ortak kişi listesinde olmadığı ya da pasif olduğu için gösterilmeyen üye sayısı. */
  gosterilmeyen: number;
}

export type EkipUyeleriSonucu =
  | { durum: 200; veri: EkipUyeleriVerisi }
  /**
   * 401 oturum yok · 403 rol ya da izin yetmiyor · 502 görünümler ya da kişi
   * listesi okunamadı · 503 erişim kaydı yazılamadı (veri gösterilmez)
   */
  | { durum: 401 | 403 | 502 | 503 };

export interface EkipUyeleriBagimliliklari {
  izinler(): Promise<Izinler>;
  /** Sprint × ekip satırları; service_role ile (server-only). */
  oku(sprintId: number, ekipId: number): Promise<EkipHamVerisi>;
  kisiler(kimlikler: readonly string[]): Promise<ReadonlyMap<string, Kisi>>;
  logYaz(log: AktarimLogu): Promise<void>;
  erisimDeposu: TopluErisimKaydiDeposu;
}

export interface EkipUyeleriGirdisi extends EkipUyeleriBagimliliklari {
  oturum: Oturum;
  sprintId: number;
  ekipId: number;
  simdi?: () => Date;
}

/** import_log'da kaynak adı (360 okumalarıyla aynı). */
const LOG_KAYNAGI = "degerlendirme";

/** Ekip detayının adresi; yetki bu adresle denetlenir (lib/yetki.ts). */
export function ekipDetayiAdresi(ekipId: number): string {
  return EKRANLAR.ekip_360_detayi.adres.replace("[id]", String(ekipId));
}

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

type SatirHatasi = Extract<AktarimLogu["hatalar"][number], { sira: number }>;

/** Log'a yalnız yer ve kod yazılır; değer (kişisel veri olabilir) yazılmaz. */
function dogrulanmis<S extends z.ZodType>(
  sema: S,
  satirlar: readonly unknown[],
  gorunum: Gorunum,
): { gecerli: z.infer<S>[]; reddedilen: number; hatalar: SatirHatasi[] } {
  const gecerli: z.infer<S>[] = [];
  const hatalar: SatirHatasi[] = [];
  let reddedilen = 0;
  satirlar.forEach((satir, i) => {
    const sonuc = dogrula(sema, satir);
    if (sonuc.basarili) {
      gecerli.push(sonuc.veri);
      return;
    }
    reddedilen += 1;
    for (const h of sonuc.hatalar)
      hatalar.push({ gorunum, sira: i + 1, alan: h.alan, kod: h.kod });
  });
  return { gecerli, reddedilen, hatalar };
}

/**
 * Sprint × ekip için birden çok yayımlanmış dönem gelirse (ör. aktarılan eski
 * dönem ile sistem dönemi) en son güncellenen dönem gösterilir.
 */
function gosterilenDonem(sonuclar: readonly SonucSatiri[]): string | null {
  let secili: SonucSatiri | null = null;
  for (const s of sonuclar) {
    if (s.indicator !== "score" || !s.participant_id) continue;
    if (secili === null || s.source_updated_at > secili.source_updated_at)
      secili = s;
  }
  return secili?.period_id ?? null;
}

/**
 * Doğrulanmış satırlardan ekranın verisi. Kişi listesinde olmayan ya da pasif
 * üye gösterilmez (360° ekranıyla aynı: eşleşmeyen kayıt).
 */
export function ekipUyeleri(
  sonuclar: readonly SonucSatiri[],
  turler: readonly TurSatiri[],
  iliskiler: readonly z.infer<typeof iliskiSemasi>[],
  kisiler: ReadonlyMap<string, Kisi>,
): EkipUyeleriVerisi {
  const yayimlanmis = sonuclar.filter(
    (s) => s.result_status === GORUNEN_SONUC_DURUMU,
  );
  const donemId = gosterilenDonem(yayimlanmis);
  if (donemId === null) {
    return { donemVar: false, uyeler: [], gosterilmeyen: 0 };
  }

  const yetkinlikAdlari = new Map<string, string>();
  for (const s of yayimlanmis) {
    if (s.competency_id !== undefined && s.competency_name)
      yetkinlikAdlari.set(s.competency_id, s.competency_name);
  }
  const sayim = akranlariSay(iliskiler.filter((i) => i.period_id === donemId));

  const turlerKisiye = new Map<string, TurSatiri[]>();
  for (const t of turler) {
    if (t.period_id !== donemId) continue;
    const liste = turlerKisiye.get(t.participant_id) ?? [];
    liste.push(t);
    turlerKisiye.set(t.participant_id, liste);
  }

  const uyeler: EkipUyesi360[] = [];
  const gorulen = new Set<string>();
  let gosterilmeyen = 0;
  for (const s of yayimlanmis) {
    if (s.period_id !== donemId || s.indicator !== "score") continue;
    const id = s.participant_id;
    if (!id || gorulen.has(id)) continue;
    gorulen.add(id);
    const kisi = kisiler.get(id);
    if (!kisi || !kisi.aktif) {
      gosterilmeyen += 1;
      continue;
    }
    const altinda = akranEsigiAltinda(
      donemId,
      id,
      sayim,
      s.teammate_score ?? null,
    );
    const puanlar = esigiUygula(
      Object.fromEntries(
        EKIP_PUAN_ALANLARI.map((alan) => [alan, s[alan] ?? null]),
      ) as Record<EkipPuanAlani, number | null>,
      altinda,
    );
    // 360° ekranındaki rol seviyesiyle aynı kural (ek-gorunumler.ts).
    const akranGizli = akranSayisiEsikAltinda(donemId, id, sayim);
    const yetkinlikler = new Map<string, UyeYetkinlikSeviyesi>();
    for (const t of turlerKisiye.get(id) ?? []) {
      if (!(SEVIYE_ROL_LISTESI as string[]).includes(t.rater_type)) continue;
      const rol = t.rater_type as SeviyeRolu;
      const yetkinlik =
        yetkinlikAdlari.get(t.competency_id) ?? "Adsız yetkinlik";
      const satir = yetkinlikler.get(t.competency_id) ?? {
        yetkinlikId: t.competency_id,
        yetkinlik,
        seviyeler: { self: null, teammate: null, mentor: null },
      };
      satir.seviyeler[rol] =
        rol === AKRAN_TURU && akranGizli ? null : (t.level_label ?? null);
      yetkinlikler.set(t.competency_id, satir);
    }
    uyeler.push({
      katilimciId: id,
      ad: kisi.ad || ADI_GIRILMEMIS,
      puanlar,
      akranEsigiAltinda: altinda,
      yetkinlikler: [...yetkinlikler.values()].sort(
        (a, b) =>
          tr(a.yetkinlik, b.yetkinlik) || tr(a.yetkinlikId, b.yetkinlikId),
      ),
    });
  }
  uyeler.sort((a, b) => tr(a.ad, b.ad) || tr(a.katilimciId, b.katilimciId));
  return { donemVar: true, uyeler, gosterilmeyen };
}

/**
 * Ekip detayının tek giriş noktası: yetki ve izin, okuma, doğrulama, erişim
 * kaydı ve okuma log'u. Yetki ve izin okumadan önce denetlenir.
 */
export async function ekipUyeleriniOku(
  girdi: EkipUyeleriGirdisi,
): Promise<EkipUyeleriSonucu> {
  const { oturum, sprintId, ekipId, simdi = () => new Date() } = girdi;
  const erisim = erisimDurumu(oturum, ekipDetayiAdresi(ekipId));
  if (erisim === 401 || oturum === null) return { durum: 401 };
  if (erisim !== 200 || !kisiselVeriyiGorebilir(oturum.rol)) {
    return { durum: 403 };
  }
  let izinler: Izinler;
  try {
    izinler = await girdi.izinler();
  } catch {
    return { durum: 403 };
  }
  if (!izinler.sonucOkur || !izinler.kisiOkur) return { durum: 403 };

  const baslangic = simdi();
  const logYaz = (log: Omit<AktarimLogu, "baslangic" | "bitis">) =>
    loguDene(LOG_KAYNAGI, () =>
      girdi.logYaz({ ...log, baslangic, bitis: simdi() }),
    );

  let ham: EkipHamVerisi;
  try {
    ham = await girdi.oku(sprintId, ekipId);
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
    ham.sonuclar.length + ham.turler.length + ham.iliskiler.length;
  const sonuclar = dogrulanmis(sonucSemasi, ham.sonuclar, "sonuc");
  const turler = dogrulanmis(turSemasi, ham.turler, "tur");
  const iliskiler = dogrulanmis(iliskiSemasi, ham.iliskiler, "iliski");
  const reddedilen =
    sonuclar.reddedilen + turler.reddedilen + iliskiler.reddedilen;
  const satirHatalari = [
    ...sonuclar.hatalar,
    ...turler.hatalar,
    ...iliskiler.hatalar,
  ];

  const kimlikler = [
    ...new Set(
      sonuclar.gecerli
        .map((s) => s.participant_id)
        .filter((id): id is string => id !== undefined),
    ),
  ];
  let kisiler: ReadonlyMap<string, Kisi>;
  try {
    kisiler =
      kimlikler.length === 0 ? new Map() : await girdi.kisiler(kimlikler);
  } catch (hata) {
    await logYaz({
      sonuc: "failed",
      islenen,
      reddedilen,
      hatalar: [...satirHatalari, okumaHatasiKaydi("kisiler", hata)],
    });
    return { durum: 502 };
  }

  const veri = ekipUyeleri(
    sonuclar.gecerli,
    turler.gecerli,
    iliskiler.gecerli,
    kisiler,
  );

  // Gösterilen her üye için erişim kaydı; yazılamazsa veri gösterilmez.
  const zaman = simdi();
  const kayitlar: ErisimKaydi[] = veri.uyeler.map((u) => ({
    kullaniciId: oturum.kullaniciId,
    katilimciId: u.katilimciId,
    ekran: "degerlendirme_360",
    zaman,
  }));
  const logSonucu = reddedilen === 0 ? "success" : "partial";
  if (kayitlar.length > 0) {
    try {
      await girdi.erisimDeposu.ekleHepsi(kayitlar);
    } catch {
      await logYaz({
        sonuc: logSonucu,
        islenen,
        reddedilen,
        hatalar: satirHatalari,
      });
      return { durum: 503 };
    }
  }
  await logYaz({
    sonuc: logSonucu,
    islenen,
    reddedilen,
    hatalar: satirHatalari,
  });
  return { durum: 200, veri };
}
