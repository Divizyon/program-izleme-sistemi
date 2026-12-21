import {
  bireyselEtkinlikDevami,
  bireyselEtkinlikSonuclari,
  formatOran,
  istanbulGunu,
  type Etkinlik,
  type EtkinlikKaydi,
  type EtkinlikSonucu,
  type Gun,
} from "@/lib/devam";
import { durumAdi } from "@/lib/gunluk-katilim";
import { iterasyondanProgram, programKapsami } from "@/lib/program-secimi";
import type { DevamSayilari } from "@/lib/devam-sayilari";

// Katılımcının etkinlik bazlı katılım detayı · T-22.1 (US-22, AC-22.1, 22.2)
//
// Katılım etkinlik bazındadır (PO Sıla Ergezen, 6 Aralık 2026): detayda program
// günleri değil, katılım alınan etkinlikler (ortak.events) tarih sırasında
// listelenir. Aynı gündeki her etkinlik ayrı satırdır.
//
//   - Gerçekleşmiş etkinlik: katılım listesiyle (T-21.1) aynı küme, yani
//     Dijital Günlük'ten katılım alınmış ve programa ait etkinlikler. Böylece
//     detaydaki sayılar listedeki satırla aynı çıkar.
//   - Gelecek etkinlik: programın takvimindeki (ortak.events) bugünden sonraki
//     etkinlikler; etiketsiz görünür.
//   - Sonuç lib/devam.ts · bireyselEtkinlikSonuclari (T-20.0): dört durum,
//     kaydı yoksa senkrona göre Katılmadı ya da Kayıt eksik.
//   - Programa başlamadan önceki etkinlikler listeye girmez (oranla aynı).

export interface DetayHamVeri {
  /** ortak.iterations */
  programlar: readonly {
    id: number;
    name: string;
    starts_on: string;
    ends_on: string;
  }[];
  /** ortak.events: programın takvimi, etkinliğin adıyla. */
  olaylar: readonly {
    id: number | string;
    iteration_id: number | null;
    starts_at: string;
    title: string;
  }[];
  /** ortak.squad_members: bu katılımcının "uye" üyelikleri. */
  uyelikler: readonly {
    squad_id: number;
    joined_on: string;
    left_on: string | null;
  }[];
  /** ortak.squads */
  squadlar: readonly { id: number; name: string }[];
  /** ortak.users: katılımcı; bulunamazsa null. */
  kullanici: { name: string; surname: string; is_active: boolean } | null;
}

/** Günlük'ten okunan etkinlik ve kayıtlar (gunlukKatiliminiOku, T-1.1). */
export interface DetayKatilimi {
  etkinlikler: readonly Etkinlik[];
  kayitlar: readonly EtkinlikKaydi[];
  /** Devam sayıları divizyon-veri'den (lib/devam-sayilari.ts); varsa kayitlar kullanılmaz. */
  sayilar?: DevamSayilari;
}

/** Etiketin görünümü. Metin her zaman yazılır; ikon ve renk tek başına anlam taşımaz. */
export interface SonucEtiketi {
  metin: string;
  ikon: string;
  renk: "success" | "warning" | "destructive" | "notr";
}

/**
 * Durum etiketleri. Her biri ayrı metin ve ayrı şekilde ikon; renk ayırt
 * edilemese de etiketler metinden ayrılır. Gelecek etkinliğin etiketi yok.
 */
export const SONUC_ETIKETLERI: Record<
  Exclude<EtkinlikSonucu, "gelecek">,
  SonucEtiketi
> = {
  attended: { metin: durumAdi("attended"), ikon: "✓", renk: "success" },
  online: { metin: durumAdi("online"), ikon: "◐", renk: "success" },
  absent: { metin: durumAdi("absent"), ikon: "✕", renk: "destructive" },
  excused: { metin: durumAdi("excused"), ikon: "!", renk: "warning" },
  kayit_eksik: { metin: "Kayıt eksik", ikon: "?", renk: "notr" },
};

export interface EtkinlikSatiri {
  id: string;
  /** Etkinliğin adı (ortak.events.title). */
  baslik: string;
  /** Başlangıç anı (ISO); ekranda lib/tarih.ts ile gösterilir. */
  baslangic: string;
  gun: Gun;
  sonuc: EtkinlikSonucu;
  /** Gelecek etkinlikte null (etiketsiz). */
  etiket: SonucEtiketi | null;
}

export interface EtkinlikDetayi {
  ad: string;
  ekip: string | null;
  /** Programa başladığı gün: bütün üyeliklerindeki en erken joined_on. */
  programaBaslangic: Gun;
  aktif: boolean;
  /** Ortak Veri'de devre dışı (users.is_active = false, T-19.1). */
  devreDisi: boolean;
  satirlar: EtkinlikSatiri[];
  katildi: number;
  katilmadi: number;
  online: number;
  mazeretli: number;
  kayitEksik: number;
  oranMetni: string;
}

/**
 * Detayın verisi. Katılımcı yoksa ya da programda üyeliği yoksa
 * "bulunamadi"; program yoksa "program_yok".
 */
export type DetayKurmaSonucu =
  | { durum: "tamam"; detay: EtkinlikDetayi }
  | { durum: "bulunamadi" | "program_yok" };

/**
 * Detay verisinin sonucu. Durumlar ekranda ayrı görünür:
 *   - tamam: Ortak Veri ve Günlük katılımı okundu.
 *   - gorunum_yok: Günlük görünümü yok; yalnızca gelecek etkinlikler görünür.
 *   - bulunamadi: katılımcı yok ya da programda üyeliği yok.
 *   - program_yok: program yok (bugünden önce başlamış dönem yok).
 *   - yetkisiz: katılım okuma izni yok.
 *   - hata: okuma hatası (sunucu log'una yazılır).
 */
export type DetayVerisi =
  | { durum: "tamam" | "gorunum_yok"; detay: EtkinlikDetayi }
  | {
      durum: "bulunamadi" | "program_yok" | "yetkisiz" | "hata";
    };

/** Üyelik bugün geçerli mi? Ayrılış günü ve sonrası geçersiz. */
function gecerli(u: DetayHamVeri["uyelikler"][number], bugun: Gun): boolean {
  return u.left_on === null || u.left_on > bugun;
}

export function etkinlikDetayiniKur(
  katilimciId: string,
  ham: DetayHamVeri,
  katilim: DetayKatilimi,
  bugun: Gun,
): DetayKurmaSonucu {
  if (ham.kullanici === null || ham.uyelikler.length === 0) {
    return { durum: "bulunamadi" };
  }
  const kapsam = programKapsami(ham.programlar.map(iterasyondanProgram), bugun);
  if (kapsam === null) return { durum: "program_yok" };

  // Ekip: bugün geçerli üyelik, o yoksa en erken başlayan (liste ile aynı).
  const uyelik = [...ham.uyelikler].sort(
    (a, b) =>
      Number(gecerli(b, bugun)) - Number(gecerli(a, bugun)) ||
      a.joined_on.localeCompare(b.joined_on),
  )[0];
  const programaBaslangic = ham.uyelikler.map((u) => u.joined_on).sort()[0];
  const ekip = ham.squadlar.find((s) => s.id === uyelik.squad_id)?.name ?? null;

  const gunluk = new Map(katilim.etkinlikler.map((e) => [e.id, e]));
  const programOlaylari = ham.olaylar
    .filter(
      (o) => o.iteration_id !== null && kapsam.kimlikler.has(o.iteration_id),
    )
    .map((o) => ({
      ...o,
      id: String(o.id),
      gun: istanbulGunu(new Date(o.starts_at)),
    }))
    .filter((o) => gunluk.has(o.id) || o.gun > bugun)
    .sort(
      (a, b) =>
        a.starts_at.localeCompare(b.starts_at) || Number(a.id) - Number(b.id),
    );

  const etkinlikler: Etkinlik[] = programOlaylari.map(
    (o) => gunluk.get(o.id) ?? { id: o.id, gun: o.gun, senkronBasarili: false },
  );
  const girdi = {
    etkinlikler,
    kayitlar: katilim.kayitlar,
    sayilar: katilim.sayilar,
    bugun,
  };
  const sonuclar = new Map(
    bireyselEtkinlikSonuclari(katilimciId, programaBaslangic, girdi).map(
      (s) => [s.etkinlikId, s.sonuc],
    ),
  );
  const devam = bireyselEtkinlikDevami(katilimciId, programaBaslangic, girdi);

  const satirlar: EtkinlikSatiri[] = [];
  for (const o of programOlaylari) {
    const sonuc = sonuclar.get(o.id);
    if (sonuc === undefined) continue; // programa başlamadan önce
    satirlar.push({
      id: o.id,
      baslik: o.title,
      baslangic: o.starts_at,
      gun: o.gun,
      sonuc,
      etiket: sonuc === "gelecek" ? null : SONUC_ETIKETLERI[sonuc],
    });
  }

  return {
    durum: "tamam",
    detay: {
      ad: `${ham.kullanici.name} ${ham.kullanici.surname}`.trim(),
      ekip,
      programaBaslangic,
      aktif: ham.kullanici.is_active && gecerli(uyelik, bugun),
      devreDisi: !ham.kullanici.is_active,
      satirlar,
      katildi: devam.katildi,
      katilmadi: devam.katilmadi,
      online: devam.online,
      mazeretli: devam.mazeretli,
      kayitEksik: devam.kayitEksik,
      oranMetni: formatOran(devam.oran),
    },
  };
}
