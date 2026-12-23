import { gunEkle, type Gun } from "@/lib/devam";
import type { EkipHaftalikGirdisi } from "@/lib/ekip-haftalik-devam";
import type { GelisimProgrami } from "@/lib/gelisim-programi";

// ÖRNEK VERİ · Animasyon ve Yeni Medya programları (CU-z8r3feekvg)
//
// PO kararı (22 Aralık): iki programın ekipleri (Animasyon 50, Yeni Medya 60 kişi) ve
// etkinlikleri henüz verilmedi; gelene kadar Direktörlük Özeti'nde örnek veri
// görünür. Buradaki ekip, kişi, etkinlik ve oranların hiçbiri gerçek değildir.
// Kurallar:
// - Ekranda örnek olduğu yazmaz (PO kararı, 22 Aralık: showcase); hiçbir yere
//   kaydedilmez.
// - Gerçek sayılara karışmaz: Direktörlük Özeti'ndeki Aktif katılımcı,
//   Planlanan ve gerçekleşen ve Yazılım programı bu dosyayı kullanmaz. Yaklaşan
//   etkinliklerde görünür (PO kararı, 23 Aralık).
// - Raporlar'da (Sıla Aktaş, 23 Aralık) Katılım seyri, Etkinlik dökümü ve Aktif
//   katılımcı (toplam 150 kişi) örnek veriyi de gösterir.
// - Gerçek veri gelince bu dosya ve kullanıldığı yerler silinir.
// - Etkinlikler ekranında program seçilince kendi programında görünür;
//   Yazılım'ın sayılarına girmez.
// - Etkinlik adları ekiplerle yapılan görüşmedeki üretim adımlarıdır (tuval:
//   Animasyon Programı, Yeni Medya Programı); günler ve sayılar örnektir.

export type OrnekProgram = Exclude<GelisimProgrami, "yazilim">;

export const ORNEK_PROGRAMLAR: readonly OrnekProgram[] = [
  "animasyon",
  "yeni_medya",
];

/** Animasyon 50, Yeni Medya 60 kişi; dört ekipte. */
const EKIP_BOYLARI: Record<OrnekProgram, readonly number[]> = {
  animasyon: [13, 13, 12, 12],
  yeni_medya: [15, 15, 15, 15],
};
const EKIP_ADLARI: Record<OrnekProgram, string> = {
  animasyon: "Animasyon Ekibi",
  yeni_medya: "Yeni Medya Ekibi",
};

export function ornekEkipler(program: OrnekProgram) {
  return EKIP_BOYLARI[program].map((boy, i) => {
    const id = `ornek-${program}-${i + 1}`;
    return {
      id,
      ad: `${EKIP_ADLARI[program]} ${i + 1}`,
      uyeler: Array.from({ length: boy }, (_, n) => `${id}-kisi-${n + 1}`),
    };
  });
}

/** Örnek ekibin programı; ekip örnek değilse null. */
export function ornekEkipProgrami(ekipAdi: string | null): OrnekProgram | null {
  return (
    ORNEK_PROGRAMLAR.find((p) =>
      ornekEkipler(p).some((e) => e.ad === ekipAdi),
    ) ?? null
  );
}

const ornekKisiler = (program: OrnekProgram) =>
  ornekEkipler(program).flatMap((e) => e.uyeler);

/** Metinden 0–99 arası sabit sayı: örnek değerler her açılışta aynıdır. */
export function yuzdelik(metin: string): number {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i++)
    h = Math.imul(h ^ metin.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) % 100;
}

export interface OrnekEtkinlik {
  id: string;
  gun: Gun;
  ad: string;
  /** ortak.events.kind karşılığı. */
  kind: "ders" | "toplanti" | "diger";
  baslangicSaati: string;
  bitisSaati: string;
  /** Ortak etkinlik birden çok programdadır. */
  programlar: readonly OrnekProgram[];
}

/** Örnek üretimin ilk haftası (Pazartesi). */
const URETIM_BASLANGICI: Gun = "2026-11-23";

/**
 * Üretim haftalarının [atölye, toplantı] adları. Animasyon iki filmi sırayla
 * üretir: listesi bitince son iki hafta döner. Yeni Medya'nın içerik adımları
 * (fikir, senaryo, çekim, kurgu) onaylarıyla birlikte baştan döner.
 */
const HAFTA_ADLARI: Record<OrnekProgram, readonly [string, string][]> = {
  animasyon: [
    ["Hikâye atölyesi", "Senaryo toplantısı"],
    ["Senaryo atölyesi", "Dramatürji toplantısı"],
    ["Karakter tasarımı atölyesi", "Mekân tasarımı toplantısı"],
    ["Konsept tasarımı atölyesi", "Storyboard toplantısı"],
    ["Rig atölyesi", "Gazze filmi toplantısı"],
    ["Animasyon üretim atölyesi", "Film 2 konu toplantısı"],
    ["Animasyon üretim atölyesi", "Gazze filmi toplantısı"],
  ],
  yeni_medya: [
    ["Fikir atölyesi", "Fikir onayı toplantısı"],
    ["Senaryo atölyesi", "Senaryo onayı toplantısı"],
    ["Çekim atölyesi", "Çekim planı toplantısı"],
    ["Kurgu atölyesi", "Yayın onayı toplantısı"],
  ],
};
/** Liste bitince baştan değil bu sıradan döner. */
const DONGU_BASI: Record<OrnekProgram, number> = {
  animasyon: 5,
  yeni_medya: 0,
};

/** Haftanın etkinlik adı; üretim başlamadan önceki haftalarda null. */
function haftaAdi(
  program: OrnekProgram,
  gun: Gun,
  kind: OrnekEtkinlik["kind"],
): string | null {
  const hafta = Math.floor(
    (Date.parse(gun) - Date.parse(URETIM_BASLANGICI)) / (7 * 86_400_000),
  );
  if (hafta < 0) return null;
  const adlar = HAFTA_ADLARI[program];
  const bas = DONGU_BASI[program];
  const i =
    hafta < adlar.length ? hafta : bas + ((hafta - bas) % (adlar.length - bas));
  return adlar[i][kind === "ders" ? 0 : 1];
}

/**
 * Haftanın günü (1 = Pazartesi) → o gün yapılan örnek etkinlik; `ad` üretim
 * başlamadan önceki haftalarda kullanılır.
 */
const HAFTALIK: Record<
  number,
  Pick<OrnekEtkinlik, "ad" | "kind" | "baslangicSaati" | "bitisSaati"> & {
    program: OrnekProgram;
  }
> = {
  1: {
    program: "yeni_medya",
    ad: "Yeni Medya atölyesi",
    kind: "ders",
    baslangicSaati: "14:00",
    bitisSaati: "16:00",
  },
  2: {
    program: "animasyon",
    ad: "Animasyon atölyesi",
    kind: "ders",
    baslangicSaati: "14:00",
    bitisSaati: "16:00",
  },
  3: {
    program: "yeni_medya",
    ad: "Yeni Medya ekip toplantısı",
    kind: "toplanti",
    baslangicSaati: "10:00",
    bitisSaati: "11:00",
  },
  4: {
    program: "animasyon",
    ad: "Animasyon ekip toplantısı",
    kind: "toplanti",
    baslangicSaati: "10:00",
    bitisSaati: "11:00",
  },
};

/** İki gün arasındaki (dahil) örnek etkinlikler; ayın ilk cuması ortaktır. */
export function ornekEtkinlikler(bas: Gun, bit: Gun): OrnekEtkinlik[] {
  const sonuc: OrnekEtkinlik[] = [];
  for (let gun = bas; gun <= bit; gun = gunEkle(gun, 1)) {
    const haftaGunu = new Date(`${gun}T00:00:00Z`).getUTCDay();
    const haftalik = HAFTALIK[haftaGunu];
    if (haftalik) {
      const { program, ...e } = haftalik;
      sonuc.push({
        id: `ornek-${gun}`,
        gun,
        ...e,
        ad: haftaAdi(program, gun, e.kind) ?? e.ad,
        programlar: [program],
      });
    } else if (haftaGunu === 5 && Number(gun.slice(8)) <= 7) {
      sonuc.push({
        id: `ornek-${gun}`,
        gun,
        ad: "Ortak buluşma",
        kind: "diger",
        baslangicSaati: "15:00",
        bitisSaati: "17:00",
        programlar: ORNEK_PROGRAMLAR,
      });
    }
  }
  return sonuc;
}

const katildi = (etkinlikId: string, kisi: string) =>
  yuzdelik(`${etkinlikId}|${kisi}`) < 80;

/** Örnek etkinliğe katılan örnek kişi sayısı. */
export function ornekKatilan(e: OrnekEtkinlik): number {
  return e.programlar
    .flatMap(ornekKisiler)
    .filter((kisi) => katildi(e.id, kisi)).length;
}

/** Raporlar'daki toplam katılımcı (Sıla Aktaş, 23 Aralık). */
export const TOPLAM_KATILIMCI = 150;

/** İlk `kisiSayisi` örnek kişiden o hafta aktif sayılanlar. */
export function ornekAktifKatilimci(hafta: Gun, kisiSayisi: number): number {
  return ORNEK_PROGRAMLAR.flatMap(ornekKisiler)
    .slice(0, Math.max(0, kisiSayisi))
    .filter((kisi) => yuzdelik(`aktif|${hafta}|${kisi}`) < 72).length;
}

/** Örnek programın devam girdisi; dönem, bugün ve sprintler gerçektir. */
export function ornekKatilimGirdisi(
  program: OrnekProgram,
  {
    programBaslangic,
    bugun,
    sprintler,
  }: Pick<EkipHaftalikGirdisi, "programBaslangic" | "bugun" | "sprintler">,
): EkipHaftalikGirdisi {
  const ekipler = ornekEkipler(program);
  const etkinlikler = ornekEtkinlikler(programBaslangic, bugun).filter((e) =>
    e.programlar.includes(program),
  );
  return {
    programBaslangic,
    bugun,
    sprintler,
    ekipler: ekipler.map(({ id, ad }) => ({ id, ad })),
    uyelikler: ekipler.flatMap((e) =>
      e.uyeler.map((katilimciId) => ({
        ekipId: e.id,
        katilimciId,
        giris: programBaslangic,
        cikis: null,
      })),
    ),
    etkinlikler: etkinlikler.map((e) => ({
      id: e.id,
      gun: e.gun,
      senkronBasarili: true,
    })),
    kayitlar: etkinlikler.flatMap((e) =>
      ornekKisiler(program).map((katilimciId) => ({
        katilimciId,
        etkinlikId: e.id,
        durum: katildi(e.id, katilimciId)
          ? ("attended" as const)
          : ("absent" as const),
      })),
    ),
  };
}

/** Örnek etkinliğe kayıtlı kişi sayısı: programlarının bütün kişileri. */
export function ornekKayit(e: OrnekEtkinlik): number {
  return e.programlar.flatMap(ornekKisiler).length;
}

/**
 * Ekip kırılımının ekipleri. Animasyon ilk iki ay ekiplere ayrılmaz (ekiple
 * görüşme, 23 Aralık): bütün kişiler tek ekiptir.
 */
function kirilimEkipleri(program: OrnekProgram) {
  const ekipler = ornekEkipler(program);
  return program === "animasyon"
    ? [
        {
          id: `ornek-${program}`,
          ad: "Animasyon ekibi",
          uyeler: ekipler.flatMap((e) => e.uyeler),
        },
      ]
    : ekipler;
}

/** Katılan başına ekip kimliği. */
export function ornekKatilanEkipleri(e: OrnekEtkinlik): string[] {
  return e.programlar.flatMap((p) =>
    kirilimEkipleri(p).flatMap((ekip) =>
      ekip.uyeler.filter((kisi) => katildi(e.id, kisi)).map(() => ekip.id),
    ),
  );
}

/** Ekip kırılımı için ekip kimliği → ad. */
export function ornekEkipAdlari(program: OrnekProgram): Record<string, string> {
  return Object.fromEntries(kirilimEkipleri(program).map((e) => [e.id, e.ad]));
}
