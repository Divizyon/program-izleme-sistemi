import {
  ekipEtkinlikDevami,
  formatOran,
  type EtkinlikDevamGirdisi,
  type EtkinlikKatilimcisi,
} from "@/lib/devam";

// Ekip özet tablosu · T-20.1 (US-20)
//
// Her ekip bir satırda: ekip adı, aktif üye sayısı ve ekip ortalama devamı.
// Ortalama ortak devam kuralının etkinlik bazındaki ekip hesabıyla
// (lib/devam.ts · ekipEtkinlikDevami, T-20.0) bulunur; burada yeniden
// yazılmaz. Böylece aynı ekip için bu tablo ile Direktörlük toplu görünümü
// (T-23.1) aynı oranı gösterir.
//
// Ekran toplu veridir (docs/kurallar/rol-ve-ekran-yetkileri.md): satırlarda
// kişi adı, kimliği ya da kişi bazlı sayı yoktur. Üyeler yalnızca sunucuda
// hesap için kullanılır.

export interface OzetEkibi {
  /** ortak.squads kimliği */
  id: string;
  /** ortak.squads adı; ekranda bu görünür */
  ad: string;
  /** Ekip üyeleri (ortak.squad_members); pasifler hesaba girmez. */
  uyeler: readonly EtkinlikKatilimcisi[];
}

export interface EkipOzetiGirdisi {
  ekipler: readonly OzetEkibi[];
  devam: EtkinlikDevamGirdisi;
}

/** Ekrana giden satır: yalnızca ekip düzeyinde alanlar. */
export interface EkipOzetiSatiri {
  ekipId: string;
  ad: string;
  aktifUyeSayisi: number;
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
      const sonuc = ekipEtkinlikDevami(ekip.uyeler, girdi.devam);
      return {
        ekipId: ekip.id,
        ad: ekip.ad,
        aktifUyeSayisi: sonuc.aktifUyeSayisi,
        oran: sonuc.oran,
        oranMetni: formatOran(sonuc.oran),
      };
    })
    .sort((a, b) => siralama.compare(a.ad, b.ad));
}
