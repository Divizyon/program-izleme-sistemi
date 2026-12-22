import {
  bireyselEtkinlikDevami,
  gunEkle,
  haftaAraligi,
  oranHesapla,
  type DevamSonucu,
  type Etkinlik,
  type Gun,
} from "@/lib/devam";
import { durumSiniflandir, karsilastirmaOrani, type Durum } from "@/lib/durum";

import type { EkipOzetiGirdisi } from "./ozet";

// Sprint › Ekip özeti V1 (tuval, Ayşegül Kocabaş 20.12): kartların, haftalık
// grafiğin ve tablonun sayıları. Oranlar ortak devam kuralından (lib/devam.ts):
// Katıldı ve Online geldi, Katılmadı ve Mazeretli gelmedi sayılır; toplu oran
// kişilerin gelme toplamı / payda toplamıdır. Kişi düzeyi veri ekrana gitmez.
//
// "Son sprint" bugüne kadar etkinliği olan son sprinttir, "önceki" ondan bir
// önceki. Hafta Pazartesi–Pazar; etkinliği olmayan hafta grafiğe girmez.

export const HAFTA_SAYISI = 5;
/** Son sprintte bu payın altında gelen "Düşük aktif" (PO Ayşegül Kocabaş, 22 Aralık). */
const AKTIF_PAYI = 50;

export interface PanoGirdisi extends EkipOzetiGirdisi {
  /** Türü program günü olan etkinliklerin kimlikleri. */
  programGunleri: ReadonlySet<string>;
  /** Programın sprintleri. */
  sprintler: readonly { baslangic: Gun; bitis: Gun }[];
}

export interface PanoEkibi {
  id: string;
  ad: string;
  uye: number;
  oran: number | null;
  /** Haftaların oranı (Pano.haftalar sırasıyla). */
  haftalik: (number | null)[];
  programGunu: number | null;
  diger: number | null;
  kritik: number;
  /** Son sprint − önceki sprint, tam puan. */
  fark: number | null;
}

export interface Pano {
  kisi: number;
  /** Katılım kayıtlarının dağılımı (kişi × etkinlik). */
  dagilim: {
    katildi: number;
    online: number;
    mazeretli: number;
    katilmadi: number;
  };
  oran: number | null;
  fark: number | null;
  durumlar: Record<Durum, number>;
  /** Sprintte etkinlik yoksa null. */
  aktivasyon: {
    aktif: number;
    dusuk: number;
    pasif: number;
    /** Aktif kişi − önceki sprintteki aktif kişi. */
    fark: number | null;
  } | null;
  /** Programın kaçıncı haftası. */
  haftalar: number[];
  ekipler: PanoEkibi[];
}

type Uye = { id: string; baslangic: Gun };
type Sayim = Pick<
  DevamSonucu,
  "katildi" | "katilmadi" | "online" | "mazeretli" | "payda"
>;

const farkAl = (a: number | null, b: number | null) =>
  a === null || b === null ? null : Math.round(a - b);

export function ekipPanosu(girdi: PanoGirdisi, esik: number): Pano {
  const { bugun } = girdi.devam;
  const etkinlikler = girdi.devam.etkinlikler.filter((e) => e.gun <= bugun);
  const aralik = (a: { baslangic: Gun; bitis: Gun }) =>
    etkinlikler.filter((e) => a.baslangic <= e.gun && e.gun <= a.bitis);

  const say = (u: Uye, alt: readonly Etkinlik[]) =>
    bireyselEtkinlikDevami(u.id, u.baslangic, {
      ...girdi.devam,
      etkinlikler: alt,
    });
  const topla = (uyeler: readonly Uye[], alt: readonly Etkinlik[]): Sayim => {
    const t = { katildi: 0, katilmadi: 0, online: 0, mazeretli: 0, payda: 0 };
    for (const u of uyeler) {
      const s = say(u, alt);
      t.katildi += s.katildi;
      t.katilmadi += s.katilmadi;
      t.online += s.online;
      t.mazeretli += s.mazeretli;
      t.payda += s.payda;
    }
    return t;
  };
  const oran = (s: Pick<Sayim, "katildi" | "payda">) =>
    oranHesapla(s.katildi, s.payda);

  const [sonSprint, oncekiSprint] = [...girdi.sprintler]
    .sort((a, b) => b.baslangic.localeCompare(a.baslangic))
    .map(aralik)
    .filter((e) => e.length > 0);
  const sprintFarki = (uyeler: readonly Uye[]) =>
    sonSprint && oncekiSprint
      ? farkAl(
          oran(topla(uyeler, sonSprint)),
          oran(topla(uyeler, oncekiSprint)),
        )
      : null;

  const haftaBaslari = [
    ...new Set(etkinlikler.map((e) => haftaAraligi(e.gun).baslangic)),
  ].sort();
  const haftaNo = (bas: Gun) =>
    Math.round((Date.parse(bas) - Date.parse(haftaBaslari[0])) / 604_800_000) +
    1;
  const haftalar = haftaBaslari.slice(-HAFTA_SAYISI);

  const programGunleri = etkinlikler.filter((e) =>
    girdi.programGunleri.has(e.id),
  );

  const kritikMi = (u: Uye) =>
    durumSiniflandir(say(u, etkinlikler).oran, esik) === "kritik";

  const ekipler = girdi.ekipler.map((e): PanoEkibi => {
    const uyeler = e.katilimcilar;
    const toplam = topla(uyeler, etkinlikler);
    const pg = topla(uyeler, programGunleri);
    return {
      id: e.id,
      ad: e.ad,
      uye: uyeler.length,
      oran: oran(toplam),
      haftalik: haftalar.map((bas) =>
        oran(topla(uyeler, aralik({ baslangic: bas, bitis: gunEkle(bas, 6) }))),
      ),
      programGunu: oran(pg),
      diger: oran({
        katildi: toplam.katildi - pg.katildi,
        payda: toplam.payda - pg.payda,
      }),
      kritik: uyeler.filter(kritikMi).length,
      fark: sprintFarki(uyeler),
    };
  });

  // Aynı kişi birden çok ekipteyse bir kez, en erken başlangıcıyla.
  const kisiler = new Map<string, Uye>();
  for (const u of girdi.ekipler.flatMap((e) => e.katilimcilar)) {
    const onceki = kisiler.get(u.id);
    if (!onceki || u.baslangic < onceki.baslangic) kisiler.set(u.id, u);
  }
  const herkes = [...kisiler.values()];
  const toplam = topla(herkes, etkinlikler);

  const durumlar = { normal: 0, sinirda: 0, kritik: 0 };
  for (const u of herkes) {
    const d = durumSiniflandir(say(u, etkinlikler).oran, esik);
    if (d) durumlar[d]++;
  }

  const aktiflik = (alt: readonly Etkinlik[]) => {
    const r = { aktif: 0, dusuk: 0, pasif: 0 };
    for (const u of herkes) {
      const o = say(u, alt).oran ?? 0;
      r[o === 0 ? "pasif" : o >= AKTIF_PAYI ? "aktif" : "dusuk"]++;
    }
    return r;
  };
  const son = sonSprint ? aktiflik(sonSprint) : null;

  return {
    kisi: herkes.length,
    dagilim: {
      katildi: toplam.katildi - toplam.online,
      online: toplam.online,
      mazeretli: toplam.mazeretli,
      katilmadi: toplam.katilmadi - toplam.mazeretli,
    },
    oran: oran(toplam),
    fark: sprintFarki(herkes),
    durumlar,
    aktivasyon: son && {
      ...son,
      fark: oncekiSprint ? son.aktif - aktiflik(oncekiSprint).aktif : null,
    },
    haftalar: haftalar.map(haftaNo),
    ekipler: ekipler.sort((a, b) => a.ad.localeCompare(b.ad, "tr")),
  };
}

/** Ekranda tam yüzde; eşikle karşılaştırmanın yuvarlaması (lib/durum.ts). */
export const yuzdeMetni = (oran: number | null) =>
  oran === null ? "—" : `%${karsilastirmaOrani(oran)}`;
