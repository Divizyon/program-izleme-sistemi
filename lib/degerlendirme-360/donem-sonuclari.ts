import { AKRAN_TURU, akranEsigiAltinda, type AkranSayimi } from "./akran-esigi";

// Program ve ekip dönem sonuçları · E5-T02 (US-5.1.2, US-5.1.3, US-5.1.4; F5.1)
//
// Seçilen dönemde (E5-T01: sprint başına seçenek, içinde sprintin ekip
// dönemleri) her yetkinlik için program ve ekip sonucu, toplam ve
// değerlendirici türüne göre.
//
//   - Program sonucu: geçerli katılımcıların sonuçlarının ortalaması, Program
//     İzleme'de hesaplanır (task kararı: 360 puanları yeniden hesaplanmaz,
//     yalnızca program ortalaması alınır). Genel dönem puanı ayrı değerdir.
//   - Ekip sonucu 360'tan hazır gelir, Program İzleme hesaplamaz (PO K11;
//     Selçuk, 12 Aralık): yetkinlik bazlı ekip ortalaması
//     pizle_360_v1.team_competency_score, genel dönem puanına dayalı ekip
//     ortalaması pizle_360_donem_v1.sprint_average_score (sayı: scored_count).
//     Türe göre ekip sonucu 360'tan gelmiyor: "veri yok" (360'tan istenecek).
//   - Program yürütücüsü türü 360'tan gelmiyor: her düzeyde "veri yok".
//   - Geçerli puan: alanında boş olmayan puan. Akranı 3'ten az katılımcının
//     akran puanı ve genel dönem puanı boştur (akran-esigi.ts); katılımcı
//     yalnızca o alanın ortalamasına ve sayısına girmez.
//   - Ölçek: 360 puanları 1–5 (divizyon-veri docs/izleme/pizle_360_v1-
//     envanter-ekip.md). Görünümlerde ölçek kolonu yok; gelince buradan okunur.
//
// Gizlilik: sunucuda dönem × ekip başına yalnızca toplam ve sayı tutulur
// (sonucBloklariniKur); katılımcı kimliği ve tek tek puan istemciye gitmez.
// Değerlendirici kimliği hiç okunmaz.

/** Değerlendirici türleri; "toplam" bütün türlerin birleşik sonucu. */
export const SONUC_TURLERI = [
  "toplam",
  "self",
  "teammate",
  "mentor",
  "program_team",
] as const;
export type SonucTuru = (typeof SONUC_TURLERI)[number];

export const SONUC_TURU_ADLARI: Readonly<Record<SonucTuru, string>> = {
  toplam: "Toplam",
  self: "Kendini",
  teammate: "Akran (ekip arkadaşı)",
  mentor: "Mentor",
  program_team: "Program yürütücüsü",
};

/** 360 puan ölçeği (bkz. dosya başı). */
export const PUAN_OLCEGI = { enAz: 1, enCok: 5 } as const;

export const VERI_YOK = "veri yok";
export const SONUC_YOK = "sonuç yok";

/** Ortalama için birikim: geçerli puanların toplamı ve sayısı. */
export interface Birikim {
  toplam: number;
  sayi: number;
}

type TurBirikimleri = Record<SonucTuru, Birikim>;

/** Bir dönemde bir ekibin birikimleri (sunucuda kurulur, istemciye gider). */
export interface EkipBlogu {
  ekip: string;
  /** Yetkinlik kimliği → türe göre katılımcı birikimleri. */
  yetkinlikler: Record<string, TurBirikimleri>;
  /** Yetkinlik kimliği → 360'ın yetkinlik bazlı ekip ortalaması. */
  ekipOrtalamalari: Record<string, number>;
  /** Genel dönem puanı, türe göre katılımcı birikimleri. */
  genel: TurBirikimleri;
  /** 360'ın genel dönem puanına dayalı ekip ortalaması ve puanlı üye sayısı. */
  ekipGenelOrtalamasi: { deger: number; sayi: number } | null;
}

export interface DonemSonucBloklari {
  ekipler: EkipBlogu[];
  /** Yetkinlik kimliği → adı. */
  yetkinlikAdlari: Record<string, string>;
}

const bosBirikimler = (): TurBirikimleri => ({
  toplam: { toplam: 0, sayi: 0 },
  self: { toplam: 0, sayi: 0 },
  teammate: { toplam: 0, sayi: 0 },
  mentor: { toplam: 0, sayi: 0 },
  program_team: { toplam: 0, sayi: 0 },
});

function ekle(b: Birikim, puan: number | null | undefined) {
  if (puan === null || puan === undefined || !Number.isFinite(puan)) return;
  b.toplam += puan;
  b.sayi += 1;
}

const turMu = (t: string): t is SonucTuru =>
  (SONUC_TURLERI as readonly string[]).includes(t) && t !== "toplam";

/** pizle_360_v1 satırının kullanılan alanları (okuma.ts'te doğrulanmış). */
export interface SonucGirdisi {
  period_id: string;
  team_name: string;
  participant_id?: string;
  competency_id?: string | number;
  competency_name?: string;
  indicator: string;
  competency_score?: number;
  team_competency_score?: number;
  self_score?: number;
  teammate_score?: number;
  mentor_score?: number;
  program_team_score?: number;
  overall_score?: number;
}

/** pizle_360_tur_v1 satırının kullanılan alanları. */
export interface TurGirdisi {
  period_id: string;
  participant_id: string;
  competency_id: string | number;
  rater_type: string;
  score?: number;
}

/** pizle_360_donem_v1 satırının kullanılan alanları (dönem × ekip). */
export interface DonemGirdisi {
  period_id: string;
  team_name?: string;
  sprint_average_score?: number;
  scored_count?: number;
}

/**
 * Dönem başına ekip blokları. Ekipler dönemin bütün sonuç satırlarından
 * (tamamlanma oranı dahil) gelir: değerlendirmeye katılıp sonucu olmayan ekip
 * de listede kalır. Katılımcının ekibi, aynı dönemdeki sonuç satırından.
 * Yetkinlik adı önce dönemin kendi satırlarından, yoksa bilinenAdlar'dan
 * (bütün dönemlerin satırları; sayfanın öteki tabloları da onu kullanır).
 */
export function sonucBloklariniKur(
  sonuclar: readonly SonucGirdisi[],
  turler: readonly TurGirdisi[],
  donemBilgileri: readonly DonemGirdisi[],
  akranSayimi: AkranSayimi,
  bilinenAdlar: ReadonlyMap<string, string> = new Map(),
): Map<string, DonemSonucBloklari> {
  const donemler = new Map<string, DonemSonucBloklari>();
  const kisininEkibi = new Map<string, string>();
  const blok = (donemId: string, ekip: string): EkipBlogu => {
    const d = donemler.get(donemId) ?? { ekipler: [], yetkinlikAdlari: {} };
    donemler.set(donemId, d);
    let e = d.ekipler.find((x) => x.ekip === ekip);
    if (!e) {
      e = {
        ekip,
        yetkinlikler: {},
        ekipOrtalamalari: {},
        genel: bosBirikimler(),
        ekipGenelOrtalamasi: null,
      };
      d.ekipler.push(e);
    }
    return e;
  };
  const yetkinlik = (e: EkipBlogu, id: string) =>
    (e.yetkinlikler[id] ??= bosBirikimler());

  for (const s of sonuclar) {
    const e = blok(s.period_id, s.team_name);
    const d = donemler.get(s.period_id)!;
    const yId = s.competency_id === undefined ? null : String(s.competency_id);
    if (yId !== null && s.competency_name) {
      d.yetkinlikAdlari[yId] = s.competency_name;
    }
    if (s.participant_id) {
      kisininEkibi.set(`${s.period_id}:${s.participant_id}`, s.team_name);
    }
    if (s.indicator === "level" && yId !== null) {
      if (s.participant_id) {
        ekle(yetkinlik(e, yId).toplam, s.competency_score);
      } else if (s.team_competency_score !== undefined) {
        e.ekipOrtalamalari[yId] = s.team_competency_score;
      }
    } else if (s.indicator === "score" && s.participant_id) {
      const altinda = akranEsigiAltinda(
        s.period_id,
        s.participant_id,
        akranSayimi,
        s.teammate_score ?? null,
      );
      ekle(e.genel.toplam, altinda ? null : s.overall_score);
      ekle(e.genel.self, s.self_score);
      ekle(e.genel.teammate, altinda ? null : s.teammate_score);
      ekle(e.genel.mentor, s.mentor_score);
      ekle(e.genel.program_team, s.program_team_score);
    }
  }

  for (const t of turler) {
    if (!turMu(t.rater_type)) continue;
    const ekip = kisininEkibi.get(`${t.period_id}:${t.participant_id}`);
    if (ekip === undefined) continue;
    // 360 eşik altında akran puanını boş verir; ilişki görünümüne göre de
    // eşik altındaysa sayılmaz (akran-esigi.ts).
    const altinda =
      t.rater_type === AKRAN_TURU &&
      akranEsigiAltinda(
        t.period_id,
        t.participant_id,
        akranSayimi,
        t.score ?? null,
      );
    if (altinda) continue;
    const e = blok(t.period_id, ekip);
    ekle(yetkinlik(e, String(t.competency_id))[t.rater_type], t.score);
  }

  // Genel dönem puanına dayalı ekip ortalaması (360, dönem × ekip). Ekip bu
  // görünümden de listeye girer.
  for (const d of donemBilgileri) {
    if (!d.team_name) continue;
    const e = blok(d.period_id, d.team_name);
    if (d.sprint_average_score !== undefined) {
      e.ekipGenelOrtalamasi = {
        deger: d.sprint_average_score,
        sayi: d.scored_count ?? 0,
      };
    }
  }

  // Dönemin satırlarında adı olmayan yetkinlik (ör. yalnız tür puanı gelen
  // dönem) "Adsız yetkinlik" kalmasın.
  for (const d of donemler.values()) {
    for (const e of d.ekipler) {
      for (const id of [
        ...Object.keys(e.yetkinlikler),
        ...Object.keys(e.ekipOrtalamalari),
      ]) {
        const ad = bilinenAdlar.get(id);
        if (d.yetkinlikAdlari[id] === undefined && ad) {
          d.yetkinlikAdlari[id] = ad;
        }
      }
    }
  }
  return donemler;
}

/** Ekranda bir değer: ortalama (yoksa null) ve kaç katılımcıdan oluştuğu. */
export interface Ortalama {
  deger: number | null;
  sayi: number;
}

export interface YetkinlikSonucu {
  id: string;
  ad: string;
  turler: Record<SonucTuru, Ortalama>;
}

export interface EkipSonucu {
  ekip: string;
  /** Dönemde hiç sonucu yok: "sonuç yok". */
  sonucVar: boolean;
  yetkinlikler: YetkinlikSonucu[];
  genel: Record<SonucTuru, Ortalama>;
}

export interface DonemSonuclari {
  program: {
    yetkinlikler: YetkinlikSonucu[];
    genel: Record<SonucTuru, Ortalama>;
  };
  ekipler: EkipSonucu[];
}

const ortalama = (b: Birikim | undefined): Ortalama =>
  !b || b.sayi === 0
    ? { deger: null, sayi: 0 }
    : { deger: b.toplam / b.sayi, sayi: b.sayi };

function topla(liste: readonly (TurBirikimleri | undefined)[]): TurBirikimleri {
  const sonuc = bosBirikimler();
  for (const b of liste) {
    if (!b) continue;
    for (const tur of SONUC_TURLERI) {
      sonuc[tur].toplam += b[tur].toplam;
      sonuc[tur].sayi += b[tur].sayi;
    }
  }
  return sonuc;
}

const turOrtalamalari = (b: TurBirikimleri) =>
  Object.fromEntries(SONUC_TURLERI.map((t) => [t, ortalama(b[t])])) as Record<
    SonucTuru,
    Ortalama
  >;

const bosOrtalamalar = (): Record<SonucTuru, Ortalama> =>
  Object.fromEntries(
    SONUC_TURLERI.map((t) => [t, { deger: null, sayi: 0 }]),
  ) as Record<SonucTuru, Ortalama>;

const tr = (a: string, b: string) => a.localeCompare(b, "tr");

/**
 * Seçilen dönemlerin program ve ekip sonuçları. Program ortalaması bütün
 * ekiplerin geçerli katılımcı puanlarından; ekip sonucu yetkinlik toplamında
 * 360'ın ekip ortalaması (sayı: puanı olan üye sayısı). Yetkinlikler program
 * genelinde birleştirilir; ekipte verisi olmayan yetkinlik "veri yok" olur.
 */
export function donemSonuclari(
  bloklar: readonly DonemSonucBloklari[],
): DonemSonuclari {
  const adlar: Record<string, string> = {};
  const ekipler = new Map<string, EkipBlogu[]>();
  for (const d of bloklar) {
    Object.assign(adlar, d.yetkinlikAdlari);
    for (const e of d.ekipler) {
      ekipler.set(e.ekip, [...(ekipler.get(e.ekip) ?? []), e]);
    }
  }
  const tumEkipBloklari = [...ekipler.values()].flat();
  const yetkinlikIdleri = [
    ...new Set(
      tumEkipBloklari.flatMap((e) => [
        ...Object.keys(e.yetkinlikler),
        ...Object.keys(e.ekipOrtalamalari),
      ]),
    ),
  ].sort((a, b) => tr(adlar[a] ?? a, adlar[b] ?? b));
  const ad = (id: string) => adlar[id] ?? "Adsız yetkinlik";

  const program = {
    yetkinlikler: yetkinlikIdleri.map((id) => ({
      id,
      ad: ad(id),
      turler: turOrtalamalari(
        topla(tumEkipBloklari.map((e) => e.yetkinlikler[id])),
      ),
    })),
    genel: turOrtalamalari(topla(tumEkipBloklari.map((e) => e.genel))),
  };

  const ekipSonuclari = [...ekipler.entries()]
    .map(([ekip, liste]): EkipSonucu => {
      const yetkinlikler = yetkinlikIdleri.map((id) => {
        const katilimci = topla(liste.map((e) => e.yetkinlikler[id]));
        const hazir = liste
          .map((e) => e.ekipOrtalamalari[id])
          .find((v) => v !== undefined);
        // Türe göre ekip sonucu 360'tan gelmiyor: "veri yok".
        const turler = bosOrtalamalar();
        turler.toplam = {
          deger: hazir ?? null,
          sayi: hazir === undefined ? 0 : katilimci.toplam.sayi,
        };
        return { id, ad: ad(id), turler };
      });
      const genelBirikim = topla(liste.map((e) => e.genel));
      const hazirGenel =
        liste.map((e) => e.ekipGenelOrtalamasi).find((v) => v !== null) ?? null;
      const genel = bosOrtalamalar();
      genel.toplam = hazirGenel ?? { deger: null, sayi: 0 };
      const sonucVar =
        yetkinlikler.some((y) => y.turler.toplam.deger !== null) ||
        hazirGenel !== null ||
        SONUC_TURLERI.some((t) => genelBirikim[t].sayi > 0) ||
        liste.some((e) =>
          Object.values(e.yetkinlikler).some((b) =>
            SONUC_TURLERI.some((t) => b[t].sayi > 0),
          ),
        );
      return {
        ekip,
        sonucVar,
        yetkinlikler,
        genel,
      };
    })
    .sort((a, b) => tr(a.ekip, b.ekip));

  return { program, ekipler: ekipSonuclari };
}

/**
 * Genel dönem puanı satırı türe göre değişir (Toplam: overall_score; tür
 * seçiliyse o türün puanı, ör. teammate_score); ad bunu söyler.
 */
export function genelSatirAdi(tur: SonucTuru): string {
  return tur === "toplam"
    ? "Genel dönem puanı"
    : `Genel dönem puanı · ${SONUC_TURU_ADLARI[tur]}`;
}

/**
 * "3,8 / 5", en çok bir ondalık (Selçuk, 13 Aralık: sayfanın geri kalanıyla
 * tutarlı); değer yoksa "veri yok" (0 gösterilmez).
 */
export function puanMetni(deger: number | null): string {
  if (deger === null) return VERI_YOK;
  const sayi = new Intl.NumberFormat("tr-TR", {
    maximumFractionDigits: 1,
  }).format(deger);
  return `${sayi} / ${PUAN_OLCEGI.enCok}`;
}

/** "12 katılımcı"; sıfırsa boş. */
export function sayiMetni(o: Ortalama): string | null {
  return o.sayi > 0 ? `${o.sayi} katılımcı` : null;
}
