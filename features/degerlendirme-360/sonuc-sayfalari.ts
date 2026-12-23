import type { DonemSonuclari } from "@/lib/degerlendirme-360/donem-sonuclari";
import {
  DEGERLENDIRICI_TURLERI,
  type DonemGorunumu,
  type IliskiGorunumu,
  type KisiPuanSatiri,
} from "@/lib/degerlendirme-360/okuma";
import { yonu, type EnvanterIterasyonu } from "@/lib/envanter-ilerlemesi";

import { katilimciSecenekleri } from "./katilimci-detayi";

// Değerlendirme sonuçları · direktör V2 (PO tasarımı: Sıla Ergezen, 20
// Aralık). Dört sayfa: Genel bakış, Katılımcı puanları, Değerlendirme, Role
// göre seviyeler. Saf mantık: 360'ın hazır değerleri sayılır, süzülür ve
// ortalaması alınır; kör nokta / gizli güç ve seviye etiketleri 360'tandır.

export const SAYFALAR = [
  { kod: "genel", ad: "Genel bakış" },
  { kod: "puanlar", ad: "Katılımcı puanları" },
  { kod: "degerlendirme", ad: "Değerlendirme" },
  { kod: "rol", ad: "Role göre seviyeler" },
] as const;

/** Yetkinliklerin ekrandaki sırası ve adları (PO, 23 Aralık). */
const YETKINLIK_SIRASI = [
  "İletişim",
  "Teknik derinlik",
  "Takım çalışması",
  "Sahiplik",
  "Problem çözme",
  "Geri bildirim",
];

/**
 * 360'taki ad → ekrandaki ad. Yalnız gösterim: hesap, süzgeç ve eşikler 360'ın
 * adıyla çalışır. Eşleme Katılımcı listesi'ndeki radarla aynıdır
 * (features/katilim-listesi/yetkinlik.ts); listede olmayan ad değişmez.
 */
const YETKINLIK_ADLARI: ReadonlyMap<string, string> = new Map([
  ["İş ve ekip", "Takım çalışması"],
  ["Kendi işin", "Sahiplik"],
  ["Ürün kararları", "Problem çözme"],
  ["Teknik kararlar", "Geri bildirim"],
]);
export const yetkinlikAdi = (ad: string) => YETKINLIK_ADLARI.get(ad) ?? ad;

/** 360 adlarını ekrandaki sıraya dizer; listede olmayan sonda, ada göre. */
export function yetkinlikSirasi(a: string, b: string): number {
  const yer = (ad: string) => {
    const i = YETKINLIK_SIRASI.indexOf(yetkinlikAdi(ad));
    return i < 0 ? YETKINLIK_SIRASI.length : i;
  };
  return yer(a) - yer(b) || a.localeCompare(b, "tr");
}

/** "Sprint 5" → "İterasyon 5", "Hazırlık Sprinti 3" → "Hazırlık İterasyonu 3". */
export const iterasyonluAd = (ad: string) =>
  ad.replace(/Sprinti\b/g, "İterasyonu").replace(/Sprint\b/g, "İterasyon");

export const KOR_NOKTA = "Kör nokta";
export const GIZLI_GUC = "Gizli güç";

/**
 * Tasarımdaki puan bantları: Gelişmeli 1–3, Yeterli 3–4, Güçlü 4–5. Yalnız
 * genel dönem puanında kullanılır; 360 o puana seviye vermiyor. Yetkinlik
 * seviyeleri 360'ın etiketidir. Bandın kural olup olmadığı PO'ya soruldu.
 */
export const PUAN_BANTLARI = [
  { ad: "Gelişmeli", alt: 1, ust: 3 },
  { ad: "Yeterli", alt: 3, ust: 4 },
  { ad: "Güçlü", alt: 4, ust: 5 },
] as const;

/** Puanın bandı ve sırası (1 = en düşük). */
export function puanBandi(puan: number): { ad: string; sira: number } {
  const i = puan < 3 ? 0 : puan < 4 ? 1 : 2;
  return { ad: PUAN_BANTLARI[i].ad, sira: i + 1 };
}

/** Role göre seviyelerin puan dilimleri (tasarım, 23 Aralık); alt sınır dahil. */
export const PUAN_DILIMLERI = [
  { ad: "1–2", alt: 1 },
  { ad: "2–3 gelişmeli", alt: 2 },
  { ad: "3–4 yeterli", alt: 3 },
  { ad: "4–4,5 güçlü", alt: 4 },
  { ad: "4,5–5", alt: 4.5 },
] as const;

/** Puanın PUAN_DILIMLERI'ndeki sırası. */
export const puanDilimi = (puan: number) =>
  Math.max(
    0,
    PUAN_DILIMLERI.findLastIndex((d) => puan >= d.alt),
  );

const tr = (a: string, b: string) => a.localeCompare(b, "tr");
const ort = (d: readonly number[]) =>
  d.length === 0 ? null : d.reduce((t, x) => t + x, 0) / d.length;

/** Etiketi (kör nokta / gizli güç) en az bir yetkinlikte taşıyan kişi sayısı. */
export function etiketliKisiSayisi(
  donemler: readonly DonemGorunumu[],
  etiket: string,
): number {
  return new Set(
    donemler.flatMap((d) =>
      d.ozFarklari.filter((o) => o.etiket === etiket).map((o) => o.katilimciId),
    ),
  ).size;
}

/** Kişi → taşıdığı farklı öz algı etiketleri. */
export function kisiEtiketleri(
  donemler: readonly DonemGorunumu[],
): Map<string, string[]> {
  const sonuc = new Map<string, string[]>();
  for (const o of donemler.flatMap((d) => d.ozFarklari)) {
    if (o.etiket === null) continue;
    const liste = sonuc.get(o.katilimciId) ?? [];
    if (!liste.includes(o.etiket)) liste.push(o.etiket);
    sonuc.set(o.katilimciId, liste.sort(tr));
  }
  return sonuc;
}

export interface OzFarkiOzeti {
  korNokta: number;
  gizliGuc: number;
  uyumlu: number;
  hesaplanamadi: number;
}

/** Kişi × yetkinlik satırları; her satır tek bir kutuda sayılır. */
export function ozFarkiOzeti(donemler: readonly DonemGorunumu[]): OzFarkiOzeti {
  const o = { korNokta: 0, gizliGuc: 0, uyumlu: 0, hesaplanamadi: 0 };
  for (const s of donemler.flatMap((d) => d.ozFarklari)) {
    if (s.etiket === KOR_NOKTA) o.korNokta++;
    else if (s.etiket === GIZLI_GUC) o.gizliGuc++;
    else if (s.fark === null) o.hesaplanamadi++;
    else o.uyumlu++;
  }
  return o;
}

export interface EnvanterOzeti {
  /** Kişilerin ortalama farkının ortalaması; farkı olan yoksa null. */
  ortalama: number | null;
  artan: number;
  sabit: number;
  azalan: number;
}

export function envanterOzeti(i: EnvanterIterasyonu | null): EnvanterOzeti {
  const kisiler = new Map<string, number[]>();
  for (const k of i?.katilimcilar ?? []) {
    if (k.fark === null) continue;
    kisiler.set(k.kisiId, [...(kisiler.get(k.kisiId) ?? []), k.fark]);
  }
  const farklar = [...kisiler.values()].map((f) => ort(f)!);
  const say = (y: string) => farklar.filter((f) => yonu(f) === y).length;
  return {
    ortalama: ort(farklar),
    artan: say("artis"),
    sabit: say("degisim_yok"),
    azalan: say("azalis"),
  };
}

export interface BolumIlerlemesi {
  bolum: string;
  baslangic: number;
  bitis: number;
  fark: number;
  artan: number;
  sabit: number;
  azalan: number;
}

/**
 * Bölüm başına ortalama başlangıç → bitiş; yalnız iki envanteri de olan
 * kişilerle. 360 ara test puanı vermediği için iki nokta vardır.
 */
export function bolumIlerlemeleri(
  i: EnvanterIterasyonu | null,
): BolumIlerlemesi[] {
  const bolumler = new Map<string, { b: number; s: number; f: number }[]>();
  for (const k of i?.katilimcilar ?? []) {
    if (k.baslangic === null || k.bitis === null || k.fark === null) continue;
    bolumler.set(k.bolum, [
      ...(bolumler.get(k.bolum) ?? []),
      { b: k.baslangic, s: k.bitis, f: k.fark },
    ]);
  }
  return [...bolumler]
    .map(([bolum, l]) => {
      const say = (y: string) => l.filter((x) => yonu(x.f) === y).length;
      return {
        bolum,
        baslangic: ort(l.map((x) => x.b))!,
        bitis: ort(l.map((x) => x.s))!,
        fark: ort(l.map((x) => x.f))!,
        artan: say("artis"),
        sabit: say("degisim_yok"),
        azalan: say("azalis"),
      };
    })
    .sort((a, b) => tr(a.bolum, b.bolum));
}

export interface PuanKarsilastirmasi {
  ad: string;
  ekip: number | null;
  program: number | null;
  fark: number | null;
  /** Bütün ekiplerin ortalaması: ekip adı → değer. */
  ekipler: ReadonlyMap<string, number | null>;
}

/**
 * Ekip düğmeleri: program ekipleri (sonucu olmasa da; PO, 22 Aralık), sonra
 * sonucu olan öteki ekipler. Ekran sonucu olan ilk ekiple açılır.
 */
export function ekipListesi(
  programEkipleri: readonly string[],
  sonuclular: readonly string[],
): { ekipler: string[]; varsayilan: string | null } {
  const ekipler = [...new Set([...programEkipleri, ...sonuclular])];
  return {
    ekipler,
    varsayilan:
      ekipler.find((e) => sonuclular.includes(e)) ?? ekipler[0] ?? null,
  };
}

/**
 * Yetkinlik ortalamaları ve genel dönem puanı: bütün ekipler, program ve
 * seçili ekibin programa farkı. Sonucu olmayan ekibin değeri boştur.
 */
export function ekipKarsilastirmasi(
  sonuc: DonemSonuclari,
  ekipAdi: string,
): PuanKarsilastirmasi[] {
  const ekip = sonuc.ekipler.find((e) => e.ekip === ekipAdi);
  const satir = (
    ad: string,
    p: number | null,
    oku: (e: DonemSonuclari["ekipler"][number]) => number | null | undefined,
  ) => {
    const e = ekip ? (oku(ekip) ?? null) : null;
    return {
      ad,
      ekip: e,
      program: p,
      fark: e === null || p === null ? null : e - p,
      ekipler: new Map(sonuc.ekipler.map((x) => [x.ekip, oku(x) ?? null])),
    };
  };
  return [
    ...[...sonuc.program.yetkinlikler]
      .sort((a, b) => yetkinlikSirasi(a.ad, b.ad))
      .map((y) =>
        satir(
          y.ad,
          y.turler.toplam.deger,
          (e) => e.yetkinlikler.find((x) => x.id === y.id)?.turler.toplam.deger,
        ),
      ),
    satir(
      GENEL_PUAN,
      sonuc.program.genel.toplam.deger,
      (e) => e.genel.toplam.deger,
    ),
  ];
}

export const GENEL_PUAN = "Genel dönem puanı";

export interface SeviyeDagilimi {
  /** En yüksek seviye başta. */
  seviyeler: { ad: string; sira: number }[];
  ekipler: { ekip: string; kisi: number; sayilar: number[] }[];
}

/**
 * Ekip başına seviyelerdeki kişi sayısı. Yetkinlikte 360'ın seviyesi; genel
 * dönem puanında tasarımın bantları (PUAN_BANTLARI).
 */
export function seviyeDagilimi(
  donemler: readonly DonemGorunumu[],
  yetkinlik: string,
): SeviyeDagilimi {
  const satirlar =
    yetkinlik === GENEL_PUAN
      ? donemler.flatMap((d) =>
          d.kisiPuanlari.flatMap((p) => {
            const puan = p.puanlar.overall_score;
            return puan === null ? [] : [{ ekip: p.ekip, ...puanBandi(puan) }];
          }),
        )
      : donemler.flatMap((d) =>
          d.kisiSeviyeleri
            .filter((s) => s.yetkinlik === yetkinlik)
            .map((s) => ({ ekip: s.ekip, ad: s.seviye, sira: s.sira ?? 0 })),
        );
  // Seviyeler dönemin bütün kayıtlarından: bu yetkinlikte kimsede olmayan
  // seviye de lejantta kalır, renkler yetkinlik değişince kaymaz.
  const tumSeviyeler: [string, number][] =
    yetkinlik === GENEL_PUAN
      ? PUAN_BANTLARI.map((b, i) => [b.ad, i + 1])
      : donemler.flatMap((d) =>
          d.kisiSeviyeleri.map((s): [string, number] => [
            s.seviye,
            s.sira ?? 0,
          ]),
        );
  const seviyeler = [...new Map(tumSeviyeler)]
    .map(([ad, sira]) => ({ ad, sira }))
    .sort((a, b) => b.sira - a.sira || tr(a.ad, b.ad));
  const ekipler = [...new Set(satirlar.map((s) => s.ekip))].sort(tr);
  return {
    seviyeler,
    ekipler: ekipler.map((ekip) => {
      const kendi = satirlar.filter((s) => s.ekip === ekip);
      return {
        ekip,
        kisi: kendi.length,
        sayilar: seviyeler.map(
          (v) => kendi.filter((s) => s.ad === v.ad).length,
        ),
      };
    }),
  };
}

/** Bitiş − başlangıç envanteri; biri yoksa null. */
export function envanterDegisimi(s: KisiPuanSatiri): number | null {
  const { baseline_inventory_score: b, end_inventory_score: e } = s.puanlar;
  return b === null || e === null ? null : e - b;
}

export type DegerlendiriciFiltresi =
  "hepsi" | "teammate" | "mentor" | "program_team";
export type Yon = "aldigi" | "verdigi";

export interface KimKimeOzeti {
  satirlar: IliskiGorunumu[];
  yetkinlikler: string[];
  /** Kişinin kendine verdiği ortalama. */
  oz: number | null;
  /** Kendisi dışındaki satırların ortalaması (süzgece göre). */
  digerleri: number | null;
  fark: number | null;
  /** Kendisi dışındaki satırlardaki farklı kişi sayısı. */
  kisi: number;
}

const TUR_SIRASI = Object.keys(DEGERLENDIRICI_TURLERI);

/**
 * Kişinin aldığı ya da verdiği puanlar (kim kime; yalnız Direktörlük, akran
 * eşiği uygulanmaz). Kendi değerlendirmesi yalnız "Hepsi"nde satır olur.
 */
export function kimKimeOzeti(
  iliskiler: readonly IliskiGorunumu[],
  kisiId: string,
  yon: Yon,
  filtre: DegerlendiriciFiltresi,
): KimKimeOzeti {
  const oz =
    iliskiler.find(
      (i) => i.turKodu === "self" && i.degerlendirilenId === kisiId,
    )?.ortalama ?? null;
  const satirlar = iliskiler
    .filter(
      (i) =>
        (yon === "aldigi" ? i.degerlendirilenId : i.degerlendirenId) ===
          kisiId &&
        (filtre === "hepsi" || i.turKodu === filtre),
    )
    .sort(
      (a, b) =>
        TUR_SIRASI.indexOf(a.turKodu) - TUR_SIRASI.indexOf(b.turKodu) ||
        tr(a.degerlendiren, b.degerlendiren) ||
        tr(a.degerlendirilen, b.degerlendirilen),
    );
  const baska = satirlar.filter((i) => i.turKodu !== "self");
  const digerleri = ort(
    baska.flatMap((i) => (i.ortalama === null ? [] : [i.ortalama])),
  );
  return {
    satirlar,
    yetkinlikler: [
      ...new Set(
        satirlar.flatMap((i) => i.yetkinlikPuanlari.map((p) => p.yetkinlik)),
      ),
    ].sort(yetkinlikSirasi),
    oz,
    digerleri,
    fark: oz === null || digerleri === null ? null : oz - digerleri,
    kisi: new Set(
      baska.map((i) =>
        yon === "aldigi" ? i.degerlendirenId : i.degerlendirilenId,
      ),
    ).size,
  };
}

/** Kişiyi değerlendiren farklı akran sayısı. */
export function akranSayisi(
  iliskiler: readonly IliskiGorunumu[],
  kisiId: string,
): number {
  return new Set(
    iliskiler
      .filter((i) => i.turKodu === "teammate" && i.degerlendirilenId === kisiId)
      .map((i) => i.degerlendirenId),
  ).size;
}

/**
 * Akran ve mentor değerlendirmesi sayısı ile beklenen sayı (tuval kuralı):
 * ekipte herkes öteki üyeleri değerlendirir, mentor herkesi bir kez → n × n.
 */
export function degerlendirmeSayisi(
  donemler: readonly DonemGorunumu[],
  iliskiler: readonly IliskiGorunumu[],
): { yapilan: number; beklenen: number; oran: number | null } {
  const yapilan = iliskiler.filter(
    (i) => i.turKodu === "teammate" || i.turKodu === "mentor",
  ).length;
  const ekipler = new Map<string, number>();
  for (const p of donemler.flatMap((d) => d.kisiPuanlari))
    ekipler.set(p.ekip, (ekipler.get(p.ekip) ?? 0) + 1);
  const beklenen = [...ekipler.values()].reduce((t, n) => t + n * n, 0);
  return {
    yapilan,
    beklenen,
    oran: beklenen === 0 ? null : Math.round((yapilan / beklenen) * 100),
  };
}

export interface RolHucresi {
  puan: number | null;
  seviye: string | null;
  sira: number | null;
}

export interface RolSatiri {
  id: string;
  ad: string;
  ekip: string | null;
  oz: RolHucresi | null;
  akran: RolHucresi | null;
  mentor: RolHucresi | null;
}

/** Bir yetkinlikte kişi başına öz, akran ve mentor puanı ile seviyesi. */
export function rolSatirlari(
  donemler: readonly DonemGorunumu[],
  yetkinlik: string,
): RolSatiri[] {
  const seviyeler = donemler
    .flatMap((d) => d.rolSeviyeleri)
    .filter((s) => s.yetkinlik === yetkinlik);
  const hucre = (id: string, tur: string): RolHucresi | null => {
    const s = seviyeler.find(
      (x) =>
        x.katilimciId === id && x.rol === (DEGERLENDIRICI_TURLERI[tur] ?? tur),
    );
    return s ? { puan: s.puan, seviye: s.seviye, sira: s.seviyeSirasi } : null;
  };
  return katilimciSecenekleri(donemler)
    .map((k) => ({
      ...k,
      oz: hucre(k.id, "self"),
      akran: hucre(k.id, "teammate"),
      mentor: hucre(k.id, "mentor"),
    }))
    .filter((k) => k.oz || k.akran || k.mentor)
    .sort((a, b) => tr(a.ekip ?? "", b.ekip ?? "") || tr(a.ad, b.ad));
}

/** "ali", "Ali" ve "ALİ" aynı sayılır. */
export function adAra<T extends { ad: string }>(
  liste: readonly T[],
  arama: string,
): T[] {
  const a = arama.trim().toLocaleLowerCase("tr");
  return a === ""
    ? [...liste]
    : liste.filter((k) => k.ad.toLocaleLowerCase("tr").includes(a));
}
