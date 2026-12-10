import {
  formatDegisim,
  haftalikDegisim,
  karsilastirilanHaftalar,
  YON_IKONLARI,
  type DegisimSonucu,
  type HaftaAraligi,
} from "@/lib/degisim";
import {
  ekipEtkinlikDevami,
  formatOran,
  type EtkinlikDevamGirdisi,
  type EtkinlikKatilimcisi,
  type Gun,
} from "@/lib/devam";
import { durumlariHesapla, type DurumluSatir } from "@/lib/esik-yeniden-hesap";
import type { KritikEsik } from "@/lib/kritik-esik";
import {
  surekliDusus,
  tamamlanmisProgramHaftalari,
  type SurekliDusus,
} from "@/lib/surekli-dusus";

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
//   Haftalık değişim (T-31.1): son biten haftanın ekip ortalaması − ondan
//   önceki haftanınki, puan olarak (lib/degisim.ts, T-31.0). Haftanın oranı o
//   haftanın etkinlikleriyle aynı ekip hesabından bulunur.
//
//   Sürekli düşüş eğilimi (T-33.1): son üç tamamlanmış program haftasında
//   H1 > H2 > H3 olan ekip etiketlenir; son iki haftanın oranı yanında yazılır
//   (lib/surekli-dusus.ts). Program haftası = içinde etkinlik olan hafta.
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
  /** Ekibin devamsız olunan etkinlik toplamı; eşit oranda sıralama için (T-29.1). */
  devamsizEtkinlik: number;
  /** Son biten hafta − önceki hafta; oranlardan biri yoksa null. */
  degisim: DegisimSonucu | null;
  /** Ekranda: "−6 puan, düşüş" ya da "—". */
  degisimMetni: string;
  /** "▲", "▼", "■"; değişim yoksa null. */
  degisimIkonu: string | null;
  /** Sürekli düşüş eğilimi (T-33.1); yoksa null. */
  surekliDusus: SurekliDusus | null;
  /** Ekranda: "Son iki hafta: %70,0 → %60,0"; eğilim yoksa null. */
  surekliDususMetni: string | null;
}

/** Ekibin verilen haftadaki ortalaması (o haftanın etkinlikleriyle). */
function haftaOrani(
  uyeler: readonly EtkinlikKatilimcisi[],
  devam: EtkinlikDevamGirdisi,
  hafta: HaftaAraligi,
): number | null {
  return ekipEtkinlikDevami(uyeler, {
    ...devam,
    etkinlikler: devam.etkinlikler.filter(
      (e) => hafta.baslangic <= e.gun && e.gun <= hafta.bitis,
    ),
  }).oran;
}

const siralama = new Intl.Collator("tr", { sensitivity: "base" });

/** Tablonun satırları; ekip adına göre (Türkçe alfabe) sıralı, her ekip bir kez. */
export function ekipOzeti(girdi: EkipOzetiGirdisi): EkipOzetiSatiri[] {
  const haftalar = karsilastirilanHaftalar(girdi.devam.bugun);
  const programHaftalari = tamamlanmisProgramHaftalari(
    girdi.devam.etkinlikler.map((e) => e.gun),
    girdi.devam.bugun,
  );
  const tekil = new Map<string, OzetEkibi>();
  for (const ekip of girdi.ekipler) tekil.set(ekip.id, ekip);

  return [...tekil.values()]
    .map((ekip) => {
      // Aktif/pasif ayrımı yok: her katılımcı aktif sayılır.
      const uyeler = ekip.katilimcilar.map((k) => ({ ...k, aktif: true }));
      const sonuc = ekipEtkinlikDevami(uyeler, girdi.devam);
      const degisim = haftalikDegisim(
        haftaOrani(uyeler, girdi.devam, haftalar.mevcut),
        haftaOrani(uyeler, girdi.devam, haftalar.onceki),
      );
      const dusus = surekliDusus(programHaftalari, (hafta) =>
        haftaOrani(uyeler, girdi.devam, hafta),
      );
      const mentorler = [...new Set(ekip.mentorler)].sort(siralama.compare);
      return {
        ekipId: ekip.id,
        ad: ekip.ad,
        mentorMetni: mentorler.length > 0 ? mentorler.join(", ") : "—",
        katilimciSayisi: sonuc.aktifUyeSayisi,
        oran: sonuc.oran,
        oranMetni: formatOran(sonuc.oran),
        devamsizEtkinlik: sonuc.katilmadi,
        degisim,
        degisimMetni: formatDegisim(degisim),
        degisimIkonu: degisim ? YON_IKONLARI[degisim.yon] : null,
        surekliDusus: dusus,
        surekliDususMetni: dusus
          ? `Son iki hafta: ${formatOran(dusus.oranlar[1])} → ${formatOran(dusus.oranlar[2])}`
          : null,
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
