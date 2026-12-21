import {
  bireyselEtkinlikDevami,
  ekipEtkinlikDevami,
  type Etkinlik,
  type Gun,
} from "@/lib/devam";
import { durumSiniflandir } from "@/lib/durum";
import { haftalikDevam, type HaftaNoktasi } from "@/lib/haftalik-devam";
import type { OrtakFiltre } from "@/lib/ortak-filtre";
import { sprintBazliDevam, type OrtakSprint } from "@/lib/sprint-devam";

import type { ListeGirdisi, ListeKatilimcisi } from "./liste";

// Katılımcılar ekranı: ekip → kişi ağacı, kişi kartı ve devam trendi · 196
//
// Ekran kendi "Devam oranı eşiği"ni taşır (kart kararı): %50 / %60 / %70,
// varsayılan %60. Sistemdeki ayarlanabilir kritik eşik (lib/kritik-esik, %80)
// bu ekranda kullanılmaz, başka ekranlarda aynen kalır. Kural belgesi:
// docs/kurallar/katilimcilar-agaci.md.
//
//   - Oranlar seçili tarih aralığındaki etkinliklerle ortak devam kuralından
//     hesaplanır (lib/devam.ts); yeni bir hesap yazılmaz.
//   - Ekibin "ort." değeri üyelerin oranlarının ortalaması değil, Katıldı
//     toplamı / paydalar toplamıdır (ekipEtkinlikDevami; ekip özetiyle aynı).
//   - Kişi, oranı eşiğin ALTINDAYSA kritiktir (eşiğe eşit olan kritik değil);
//     oranı yoksa "veri yok" (ne kritik ne eşiğin üstünde).
//   - Kişi kodu (S01, S02…) veride yok; ekibin aktif üyeleri ada göre
//     (Türkçe alfabe) sıralanıp 1'den numaralanır. Filtreden bağımsızdır:
//     kod, kişinin ekibindeki sırasıdır.

/** Ekranın seçilebilir devam oranı eşikleri (puan). */
export const ESIKLER = [50, 60, 70] as const;
export type Esik = (typeof ESIKLER)[number];
export const VARSAYILAN_ESIK: Esik = 60;
/** Adres parametresi: ?esik=70. Ortak filtrenin parçası değildir. */
export const ESIK_PARAMETRESI = "esik";

/** Adresteki eşik değeri; geçersiz ya da yoksa varsayılan. */
export function esigiOku(deger: string | string[] | undefined): Esik {
  const ilk = Array.isArray(deger) ? deger[0] : deger;
  const sayi = Number(ilk);
  return ESIKLER.find((e) => e === sayi) ?? VARSAYILAN_ESIK;
}

export type KisiDurumu = "kritik" | "ustunde" | "veri_yok";

/** Oran eşiğin altındaysa kritik; oran yoksa veri yok. */
export function kisiDurumu(oran: number | null, esik: number): KisiDurumu {
  const durum = durumSiniflandir(oran, esik);
  if (durum === null) return "veri_yok";
  return durum === "kritik" ? "kritik" : "ustunde";
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/** S01, S02…: iki haneli, 1'den. */
export function kisiKodu(sira: number): string {
  return `S${String(sira).padStart(2, "0")}`;
}

export interface AgacKisisi {
  id: string;
  ad: string;
  /** "S01"; ekip içinde ada göre sıra. */
  kod: string;
  ekip: string;
  /** İmzalı fotoğraf adresi; yoksa null (baş harfler). */
  fotografAdresi: string | null;
  /** Seçili aralıktaki devam oranı, 0–100; sayılan etkinlik yoksa null. */
  oran: number | null;
  katildi: number;
  devamsiz: number;
  durum: KisiDurumu;
  /** Sprint katılımı: son başlamış sprintte kişinin oranı; yoksa null. */
  sprintOrani: number | null;
}

export interface AgacEkibi {
  ad: string;
  kisiSayisi: number;
  /** Ekibin ortalama devamı (katıldı / payda); oran yoksa null. */
  ortalama: number | null;
  kisiler: AgacKisisi[];
}

export interface AgacModeli {
  kisiSayisi: number;
  ekipSayisi: number;
  ekipler: AgacEkibi[];
  /** Kartın "Sprint katılımı" barının sprinti; yoksa null. */
  sprintAdi: string | null;
}

export interface EkipSecenegi {
  ad: string;
  kisiSayisi: number;
}

export type AgacGirdisi = ListeGirdisi;

/** Ekipte olan aktif katılımcılar, ekibe göre gruplu. */
function ekiplereAyir(
  katilimcilar: readonly ListeKatilimcisi[],
): Map<string, ListeKatilimcisi[]> {
  const gruplar = new Map<string, ListeKatilimcisi[]>();
  for (const k of katilimcilar) {
    if (!k.aktif || k.ekip === null) continue;
    const liste = gruplar.get(k.ekip) ?? [];
    liste.push(k);
    gruplar.set(k.ekip, liste);
  }
  for (const liste of gruplar.values())
    liste.sort((a, b) => siralama.compare(a.ad, b.ad));
  return gruplar;
}

/** Ekip seçicisinin satırları: ekip adı ve kişi sayısı, ada göre. */
export function ekipSecenekleri(
  katilimcilar: readonly ListeKatilimcisi[],
): EkipSecenegi[] {
  return [...ekiplereAyir(katilimcilar)]
    .map(([ad, liste]) => ({ ad, kisiSayisi: liste.length }))
    .sort((a, b) => siralama.compare(a.ad, b.ad));
}

/** Bugün başlamış son sprint (kişi kartındaki sprint katılımı); yoksa null. */
export function guncelSprint(
  sprintler: readonly OrtakSprint[],
  bugun: Gun,
): OrtakSprint | null {
  const baslamis = sprintler.filter((s) => s.baslangic <= bugun);
  if (baslamis.length === 0) return null;
  return baslamis.reduce((son, s) =>
    s.baslangic > son.baslangic ||
    (s.baslangic === son.baslangic && s.id > son.id)
      ? s
      : son,
  );
}

/**
 * Ağaç: seçili ekipler (boşsa hepsi) ve kişileri. etkinlikler seçili tarih
 * aralığıyla süzülmüş olarak verilir; sprint oranı aralıktan bağımsız,
 * sprintin kendi etkinlikleriyle hesaplanır.
 */
export function agacModeli(
  girdi: AgacGirdisi,
  ekipFiltresi: readonly string[],
  etkinlikler: readonly Etkinlik[],
  esik: number,
): AgacModeli {
  const gruplar = ekiplereAyir(girdi.katilimcilar);
  const secili = [...gruplar.keys()]
    .filter((ad) => ekipFiltresi.length === 0 || ekipFiltresi.includes(ad))
    .sort(siralama.compare);
  const sprint = guncelSprint(girdi.sprintler ?? [], girdi.bugun);
  const sprintEtkinlikleri = sprint
    ? girdi.etkinlikler.filter(
        (e) => sprint.baslangic <= e.gun && e.gun <= sprint.bitis,
      )
    : [];

  const ekipler = secili.map((ekipAdi): AgacEkibi => {
    const uyeler = gruplar.get(ekipAdi)!;
    const kisiler = uyeler.map((k, i): AgacKisisi => {
      const devam = bireyselEtkinlikDevami(k.id, k.baslangic, {
        ...girdi,
        etkinlikler,
      });
      const sprintDevami = sprint
        ? bireyselEtkinlikDevami(k.id, k.baslangic, {
            ...girdi,
            etkinlikler: sprintEtkinlikleri,
          }).oran
        : null;
      return {
        id: k.id,
        ad: k.ad,
        kod: kisiKodu(i + 1),
        ekip: ekipAdi,
        fotografAdresi: girdi.fotograflar?.[k.id] ?? null,
        oran: devam.oran,
        katildi: devam.katildi,
        devamsiz: devam.katilmadi,
        durum: kisiDurumu(devam.oran, esik),
        sprintOrani: sprintDevami,
      };
    });
    const ortalama = ekipEtkinlikDevami(
      uyeler.map((k) => ({ id: k.id, aktif: true, baslangic: k.baslangic })),
      { ...girdi, etkinlikler },
    ).oran;
    return { ad: ekipAdi, kisiSayisi: kisiler.length, ortalama, kisiler };
  });

  return {
    kisiSayisi: ekipler.reduce((t, e) => t + e.kisiSayisi, 0),
    ekipSayisi: ekipler.length,
    ekipler,
    sprintAdi: sprint?.ad ?? null,
  };
}

export interface TrendNoktasi {
  /** Sıra numarası (1'den). */
  no: number;
  /** "3. hafta" ya da sprintin adı. */
  ad: string;
  baslangic: Gun;
  bitis: Gun;
  oran: number | null;
  devamEdiyor: boolean;
  /** Oran eşiğin altında (oran yoksa false). */
  esikAltinda: boolean;
}

export interface TrendModeli {
  haftalik: TrendNoktasi[];
  sprint: TrendNoktasi[];
}

/**
 * Devam trendi: seçili ekiplerin (boşsa tüm ekiplerin) aktif katılımcıları
 * tek grup; seçili tarih aralığına değen hafta ve sprintler. Etkinlikler
 * aralıkla süzülür, böylece aralığa taşan hafta yalnızca aralıktaki
 * etkinliklerle hesaplanır.
 */
export function trendModeli(
  girdi: AgacGirdisi,
  filtre: Pick<OrtakFiltre, "ekipler" | "tarih">,
  esik: number,
): TrendModeli {
  const katilimcilar = girdi.katilimcilar
    .filter(
      (k) =>
        k.aktif &&
        k.ekip !== null &&
        (filtre.ekipler.length === 0 || filtre.ekipler.includes(k.ekip)),
    )
    .map((k) => ({ id: k.id, aktif: true, baslangic: k.baslangic }));
  const aralik =
    filtre.tarih.tur === "aralik"
      ? { ilk: filtre.tarih.baslangic, son: filtre.tarih.bitis }
      : null;
  const etkinlikler = aralik
    ? girdi.etkinlikler.filter(
        (e) => aralik.ilk <= e.gun && e.gun <= aralik.son,
      )
    : girdi.etkinlikler;
  const kesisir = (baslangic: Gun, bitis: Gun) =>
    aralik === null || (baslangic <= aralik.son && bitis >= aralik.ilk);
  const programBaslangic = [...girdi.programGunleri].sort()[0];
  const ortak = {
    etkinlikler,
    kayitlar: girdi.kayitlar,
    sayilar: girdi.sayilar,
    bugun: girdi.bugun,
  };

  const haftalar: HaftaNoktasi[] =
    programBaslangic === undefined
      ? []
      : haftalikDevam({ ...ortak, katilimcilar, programBaslangic });
  const altinda = (oran: number | null) =>
    oran !== null && kisiDurumu(oran, esik) === "kritik";

  return {
    haftalik: haftalar
      .filter((h) => kesisir(h.baslangic, h.bitis))
      .map((h) => ({
        no: h.no,
        ad: `${h.no}. hafta`,
        baslangic: h.baslangic,
        bitis: h.bitis,
        oran: h.oran,
        devamEdiyor: h.devamEdiyor,
        esikAltinda: altinda(h.oran),
      })),
    sprint: sprintBazliDevam({
      ...ortak,
      katilimcilar,
      programBaslangic: programBaslangic ?? girdi.bugun,
      sprintler: girdi.sprintler ?? [],
    })
      .filter((s) => kesisir(s.baslangic, s.bitis))
      .map((s) => ({
        no: s.no,
        ad: s.ad,
        baslangic: s.baslangic,
        bitis: s.bitis,
        oran: s.oran,
        devamEdiyor: s.devamEdiyor,
        esikAltinda: altinda(s.oran),
      })),
  };
}
