import {
  DONEMLIK_ILERLEME_YOK,
  donemlikIlerlemeYokDurumlari,
  type UyariDurumu as DonemlikDurum,
} from "@/lib/donemlik-ilerleme-uyarisi";
import type { YetkinlikIsareti } from "@/lib/ilerleme-isareti";
import {
  EPIC7_ESIKLERI,
  type UyariDurumu,
  type UyariKurali,
} from "@/lib/uyari";

// "Birden fazla dönem ilerleme yok" kuralının uyarı kaydına adaptörü · E7-T03
//
// E7-T03'ün kural fonksiyonu (lib/donemlik-ilerleme-uyarisi.ts) ekibi adla
// verir; E5-T06'nın işaretlerinde ekip kimliği yok. Uyarı kaydında (E7-T01)
// ise konu ve squad_ref ekip kimliğidir (String(ortak.squads.id)); E7-T02 ve
// Uyarılar ekranı (E7-T04) da böyle yazar ve okur. Burada ad kimliğe
// çevrilir, yoksa ekip filtresi ve ekip adı E7-T03 uyarılarında çalışmaz.
//
// Eşleme E6-T05'teki gibi (lib/dikkat-isaretleri.ts): ekip adı, boşlukları
// kırpılarak ortak.squads adıyla birebir. Uydurma eşleme yok:
//   - Eşleşmeyen ekip uyarısı açılmaz.
//   - Ekibi eşleşmeyen katılımcının uyarısı açılır, squad_ref boş kalır
//     (kişinin uyarısı ad farkı yüzünden kaybolmasın).
//   - Aynı adı taşıyan birden çok ekip varsa ad eşleşmemiş sayılır.
// Eşleşmeyen tekil ad sayısı döner; çağıran loglar.

/** ortak.squads satırı: kimlik ve ad. */
export interface EkipKimligi {
  id: number;
  ad: string;
}

export interface DonemlikUyariCevirisi {
  durumlar: UyariDurumu[];
  /** Kimliğe çevrilemeyen tekil ekip adı sayısı. */
  eslesmeyenEkip: number;
}

function adKimlikHaritasi(
  ekipler: readonly EkipKimligi[],
): Map<string, number | null> {
  const harita = new Map<string, number | null>();
  for (const e of ekipler) {
    const ad = e.ad.trim();
    // Aynı ad iki ekipteyse hangisi olduğu bilinmez: null (eşleşmez).
    harita.set(ad, harita.has(ad) ? null : e.id);
  }
  return harita;
}

/**
 * E7-T03 durumlarını uyarı kaydının durumlarına çevirir: konu ve squad_ref
 * ekip kimliği olur, bağlantı kuralın kaynak ekranıdır.
 */
export function donemlikDurumlariniCevir(
  durumlar: readonly DonemlikDurum[],
  ekipler: readonly EkipKimligi[],
): DonemlikUyariCevirisi {
  const kimlikler = adKimlikHaritasi(ekipler);
  const eslesmeyen = new Set<string>();
  const sonuc: UyariDurumu[] = [];

  for (const d of durumlar) {
    const ad = d.ekipAdi?.trim() || null;
    const id = ad === null ? null : (kimlikler.get(ad) ?? null);
    if (ad !== null && id === null) eslesmeyen.add(ad);
    const ekipRef = id === null ? null : String(id);

    if (d.konuTuru === "ekip" && ekipRef === null) continue;
    sonuc.push({
      tur: DONEMLIK_ILERLEME_YOK,
      konu:
        d.konuTuru === "ekip"
          ? { tur: "ekip", id: ekipRef as string }
          : { tur: "katilimci", id: d.konuId },
      ekipRef,
      aciklama: d.aciklama,
      deger: d.deger,
      esik: d.esik,
      baglanti: d.kaynak,
    });
  }

  return { durumlar: sonuc, eslesmeyenEkip: eslesmeyen.size };
}

/** E5-T06'nın dönem bazında işaretleri ve sonucu olan dönemler. */
export interface DonemlikIsaretVerisi {
  /** Eskiden yeniye; sonuncusu güncel dönem. */
  donemler: readonly string[];
  isaretler: readonly YetkinlikIsareti[];
}

/**
 * Kural (UyariKurali): işaretler, ekipler ve eşik aynı anda okunur. İşaret
 * verisi yoksa (E5-T06 henüz bağlı değil) ya da bir okuma hata verirse hata
 * fırlatır; Epic 7 türü "hesaplanmadı" sayar ve açık uyarılarına dokunmaz
 * (veri yokken uyarı kapanmasın). Tabloda eşik yoksa varsayılan 2 dönem.
 * Tür kapalıyken Epic 7 kuralı hiç çağırmaz; bu yüzden tür burada açık sayılır.
 */
export function donemlikIlerlemeYokKurali(b: {
  isaretler(): Promise<DonemlikIsaretVerisi | null>;
  ekipler(): Promise<readonly EkipKimligi[]>;
  esik(): Promise<number | null>;
  /** Eşleşmeyen ekip adı sayısı (0'dan büyükse çağrılır). */
  eslesmeyeniLogla?(sayi: number): void;
}): UyariKurali {
  return {
    tur: DONEMLIK_ILERLEME_YOK,
    async hesapla() {
      const [veri, ekipler, esik] = await Promise.all([
        b.isaretler(),
        b.ekipler(),
        b.esik(),
      ]);
      if (veri === null) throw new Error("İlerleme işaretleri okunamadı");
      const { durumlar, eslesmeyenEkip } = donemlikDurumlariniCevir(
        donemlikIlerlemeYokDurumlari({
          donemler: veri.donemler,
          isaretler: veri.isaretler,
          turAcik: true,
          donemSayisi: esik ?? EPIC7_ESIKLERI.donem_sayisi.varsayilan,
        }),
        ekipler,
      );
      if (eslesmeyenEkip > 0) b.eslesmeyeniLogla?.(eslesmeyenEkip);
      return durumlar;
    },
  };
}
