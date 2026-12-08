import {
  ekipEtkinlikDevami,
  formatOran,
  type EtkinlikDevamGirdisi,
  type Gun,
} from "@/lib/devam";
import { durumlariHesapla, type DurumluSatir } from "@/lib/esik-yeniden-hesap";
import type { KritikEsik } from "@/lib/kritik-esik";

// Ekip özet tablosu · T-20.1 (US-20)
//
// Her ekip bir satırda: ekip adı, mentor, ekipteki katılımcı sayısı ve ekip
// ortalama devamı. Ekipler, mentorlar ve katılımcılar Ortak Veri'den gelir;
// ayrı bir ekip tablosu tutulmaz.
//
//   Katılımcılar arasında aktif/pasif ayrımı yoktur (task tanımı): ekibin
//   bütün katılımcıları sayıya ve ortalamaya girer.
//   Ortalama ortak devam kuralının etkinlik bazındaki ekip hesabıyla
//   (lib/devam.ts · ekipEtkinlikDevami, T-20.0) bulunur; burada yeniden
//   yazılmaz. Her katılımcı programa başladığı günden sonraki etkinliklerle
//   girer; sonradan başlayanın önceki etkinlikleri ortalamayı düşürmez.
//
// Ekran toplu veridir (docs/kurallar/rol-ve-ekran-yetkileri.md): satırlarda
// katılımcı adı, kimliği ya da kişi bazlı sayı yoktur. Katılımcılar yalnızca
// sunucuda hesap için kullanılır.

export interface OzetKatilimcisi {
  id: string;
  /** Programa başladığı gün (ortak.squad_members.joined_on). */
  baslangic: Gun;
}

export interface OzetEkibi {
  /** ortak.squads kimliği */
  id: string;
  /** ortak.squads adı; ekranda bu görünür */
  ad: string;
  /** Mentorların adları (Ortak Veri); ekranda gösterilir. */
  mentorler: readonly string[];
  katilimcilar: readonly OzetKatilimcisi[];
}

export interface EkipOzetiGirdisi {
  ekipler: readonly OzetEkibi[];
  devam: EtkinlikDevamGirdisi;
}

/** Ekrana giden satır: yalnızca ekip düzeyinde alanlar. */
export interface EkipOzetiSatiri {
  ekipId: string;
  ad: string;
  /** Ekranda: "Ayşe Yılmaz, Ali Kaya" ya da "—". */
  mentorMetni: string;
  katilimciSayisi: number;
  /** 0–100; payda 0 ise null. */
  oran: number | null;
  /** Ekranda: "%80,0" ya da "—". */
  oranMetni: string;
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/** Tablonun satırları; ekip adına göre (Türkçe alfabe) sıralı, her ekip bir kez. */
export function ekipOzeti(girdi: EkipOzetiGirdisi): EkipOzetiSatiri[] {
  const tekil = new Map<string, OzetEkibi>();
  for (const ekip of girdi.ekipler) tekil.set(ekip.id, ekip);

  return [...tekil.values()]
    .map((ekip) => {
      // Aktif/pasif ayrımı yok: her katılımcı aktif sayılır.
      const sonuc = ekipEtkinlikDevami(
        ekip.katilimcilar.map((k) => ({ ...k, aktif: true })),
        girdi.devam,
      );
      const mentorler = [...new Set(ekip.mentorler)].sort(siralama.compare);
      return {
        ekipId: ekip.id,
        ad: ekip.ad,
        mentorMetni: mentorler.length > 0 ? mentorler.join(", ") : "—",
        katilimciSayisi: sonuc.aktifUyeSayisi,
        oran: sonuc.oran,
        oranMetni: formatOran(sonuc.oran),
      };
    })
    .sort((a, b) => siralama.compare(a.ad, b.ad));
}

/** Tablonun satırı ve T-26.0'a göre durumu (Kritik / Sınırda / Normal ya da yok). */
export type DurumluEkipOzetiSatiri = DurumluSatir<EkipOzetiSatiri>;

/**
 * Ekip özet satırlarına durum etiketi atar (T-26.1 · US-26). Her ekibe tek
 * etiket; sınıflandırma ortak durum kuralından (T-26.0), eşik değişince
 * yeniden hesap T-25.2'den gelir. Durum saklanmaz, her çizimde eşikle
 * yeniden hesaplanır; oranı olmayan ekipte (—) etiket yoktur.
 */
export function durumluEkipOzeti(
  girdi: EkipOzetiGirdisi,
  esik: KritikEsik,
): DurumluEkipOzetiSatiri[] {
  return durumlariHesapla(ekipOzeti(girdi), esik);
}
