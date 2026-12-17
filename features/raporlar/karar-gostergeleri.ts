import type { Ay, Metrik } from "@/lib/aylik-degisim";
import { ayinGunleri } from "@/lib/aylik-devam";
import { formatOran, istanbulGunu, type Gun } from "@/lib/devam";
import type { GelisimSatiri } from "@/lib/gelisim-sutunu";
import type { OncekiAyOkumasi } from "@/lib/onceki-ay-oku";
import {
  KISMI_VERI,
  ONCEKI_AY_VERISI_YOK,
  oncekiAyAlani,
} from "@/lib/onceki-ay-durumu";
import {
  AY_TAMAMLANMADI,
  VERI_YOK,
  type GostergeOkumasi,
} from "@/lib/rapor-kurallari";
import type { Sprint } from "@/lib/ekip-listesi";
import type { HedefGerceklesenVerisi } from "@/lib/hedef-gerceklesen-oku";
import { tamamlanmaYuzdesi } from "@/lib/urun-hedef-gerceklesen";
import { yanitSuresiMetni } from "@/lib/yanit-suresi";

import type { SprintOzeti } from "./sprint-ozeti";

// Karar bekleyen göstergeler (E9-T03 · US-9.1.2 AC-1, 3, 6, 7, 8; US-9.1.3
// AC-9). Saf: değerler ilgili görünümün hesabından gelir, burada yalnız hangi
// değerin alınacağı ve metni seçilir. E9 yeniden hesaplamaz.

const YOK: GostergeOkumasi = { durum: "yok" };

export const DONEM_SONUCU_YOK = "Bu ay yeni dönem sonucu yok";
export const ONCEKI_AY_VERISI_YOK_METNI = "Önceki ay verisi yok";

/**
 * Ay sonu kaydının (E8-T09) metrikleri: anahtar ve değişimin yönü. Direktörlük
 * özetinin metrikleriyle (features/direktorluk-ozeti/metrikler.ts ·
 * OZET_METRIKLERI) aynı; özellikler birbirini içe aktarmadığı için burada
 * yazılı. Anahtar orada değişirse burada da değişir.
 */
export const AY_SONU_METRIKLERI = {
  katilim_devam: { tur: "oran", iyiYon: "artis" },
  destek_ilk_yanit: { tur: "sure", iyiYon: "azalis" },
  urun_gerceklesen: { tur: "sayi", iyiYon: "artis" },
} as const satisfies Record<string, Metrik>;

export type AySonuMetrigi = keyof typeof AY_SONU_METRIKLERI;

/** Seçilen ayın ve önceki ayın saklanan değerleri. */
export interface SaklananIkiAy {
  bu: OncekiAyOkumasi;
  onceki: OncekiAyOkumasi;
}

function saklanan(okuma: OncekiAyOkumasi, anahtar: AySonuMetrigi) {
  return okuma.durum === "tamam" ? (okuma.degerler.get(anahtar) ?? null) : null;
}

/**
 * Önceki aya göre değişim (E8-T07/T08): seçilen ayın ve önceki ayın ay sonunda
 * saklanan değerlerinin farkı, E8'in metniyle. İçinde bulunulan ayın değeri
 * henüz saklanmadığı için "Ay tamamlanmadı"; ay değeri yoksa "Veri yok".
 */
export function aylikDegisimMetni(
  anahtar: AySonuMetrigi,
  ay: Ay,
  buAy: Ay,
  degerler: SaklananIkiAy | null,
): string {
  if (ay >= buAy) return AY_TAMAMLANMADI;
  if (degerler === null || degerler.bu.durum === "hata") return VERI_YOK;
  const bu = saklanan(degerler.bu, anahtar);
  if (bu === null || degerler.onceki.durum === "hata") return VERI_YOK;
  const onceki = saklanan(degerler.onceki, anahtar);
  const alan = oncekiAyAlani({
    metrik: AY_SONU_METRIKLERI[anahtar],
    simdiki: bu.deger,
    onceki,
    buAy: ay,
    kismiBaslangic: null,
  });
  const fark =
    alan.farkMetni === ONCEKI_AY_VERISI_YOK
      ? ONCEKI_AY_VERISI_YOK_METNI
      : (alan.farkMetni ?? VERI_YOK);
  return bu.kismi || onceki?.kismi ? `${fark} · ${KISMI_VERI}` : fark;
}

/**
 * Seçilen ayın sonuna denk gelen en son tamamlanmış sprint: bitişi ayın son
 * gününde ya da önce ve bugünden önce olan sprintlerin en geç biteni.
 */
export function aySonuSprinti(
  sprintler: readonly Sprint[],
  ay: Ay,
  bugun: Gun,
): Sprint | null {
  const { bitis } = ayinGunleri(ay);
  let secilen: Sprint | null = null;
  for (const s of sprintler) {
    if (s.bitis > bitis || s.bitis >= bugun) continue;
    if (
      secilen === null ||
      s.bitis > secilen.bitis ||
      (s.bitis === secilen.bitis && s.id > secilen.id)
    )
      secilen = s;
  }
  return secilen;
}

/**
 * Sprint plan uyumu ve geride kalan ekip sayısı (E3): sprint özetinin
 * (Üretim görünümünün) değerleri; açıklamada sprint adı.
 */
export function sprintGostergeleri(ozet: SprintOzeti | null): {
  planUyumu: GostergeOkumasi;
  gerideEkip: GostergeOkumasi;
} {
  if (ozet === null || ozet.tur !== "ozet") {
    return { planUyumu: YOK, gerideEkip: YOK };
  }
  const aciklama = ozet.sprint.ad;
  return {
    planUyumu:
      ozet.planUyumu === null
        ? YOK
        : { durum: "var", deger: formatOran(ozet.planUyumu), aciklama },
    gerideEkip: {
      durum: "var",
      deger: new Intl.NumberFormat("tr-TR").format(ozet.gerideEkipler.length),
      aciklama,
    },
  };
}

/**
 * Talep yanıt süresi (E6, program düzeyi). İçinde bulunulan ayda E6'nın
 * güncel değeri; biten ayda ay sonunda saklanan değer (E8-T09).
 * `canliMs` undefined: talep verisi okunamadı.
 */
export function talepYanitGostergesi(
  ay: Ay,
  buAy: Ay,
  canliMs: number | null | undefined,
  degerler: SaklananIkiAy | null,
): GostergeOkumasi {
  if (ay >= buAy) {
    return canliMs === undefined
      ? YOK
      : { durum: "var", deger: yanitSuresiMetni(canliMs) };
  }
  const s = degerler ? saklanan(degerler.bu, "destek_ilk_yanit") : null;
  return s === null ? YOK : { durum: "var", deger: yanitSuresiMetni(s.deger) };
}

/**
 * Ürün hedefi (E6, E8): "8 / 20 ürün · %40". Hedef program dönemi için girilen
 * tek hedeftir. Gerçekleşen içinde bulunulan ayda E6'nın güncel değeri, biten
 * ayda ay sonunda saklanan değer. Hedef yoksa "Hedef girilmedi".
 */
export function urunHedefiGostergesi(
  ay: Ay,
  buAy: Ay,
  veri: HedefGerceklesenVerisi | null,
  degerler: SaklananIkiAy | null,
): GostergeOkumasi {
  if (veri === null || veri.durum !== "tamam" || veri.bolum.durum !== "tamam")
    return YOK;
  const { hedef, hedefMetni } = veri.bolum;
  if (hedef === null) return { durum: "var", deger: hedefMetni };
  let gerceklesen: number | null = veri.bolum.gerceklesen;
  if (ay < buAy) {
    gerceklesen = degerler
      ? (saklanan(degerler.bu, "urun_gerceklesen")?.deger ?? null)
      : null;
  }
  if (gerceklesen === null) return YOK;
  const sayi = new Intl.NumberFormat("tr-TR");
  const yuzde = tamamlanmaYuzdesi(gerceklesen, hedef);
  return {
    durum: "var",
    deger:
      `${sayi.format(gerceklesen)} / ${sayi.format(hedef)} ürün` +
      (yuzde === null ? "" : ` · %${sayi.format(yuzde)}`),
  };
}

/**
 * Program düzeyi dönem sonucu (E5): seçilen ayın sonu itibarıyla son kapanan
 * (yayımlanan) 360° dönemi, adıyla. Dönem sprint başınadır; adı sprintin
 * adıdır (E8 gelişim kartı gibi). O ay yeni dönem kapanmadıysa "Bu ay yeni
 * dönem sonucu yok". Puan ve harf notu yok.
 */
export function donemSonucuGostergesi(
  ay: Ay,
  satirlar: readonly GelisimSatiri[] | null,
  sprintAdlari: ReadonlyMap<number, string>,
): GostergeOkumasi {
  if (satirlar === null) return YOK;
  const { baslangic, bitis } = ayinGunleri(ay);
  let son: { sprintId: number; an: string; gun: Gun } | null = null;
  for (const s of satirlar) {
    if (
      s.result_status !== "published" ||
      s.sprint_id === undefined ||
      s.published_at === undefined
    )
      continue;
    const gun = istanbulGunu(new Date(s.published_at));
    if (gun > bitis) continue;
    if (son === null || Date.parse(s.published_at) > Date.parse(son.an)) {
      son = { sprintId: s.sprint_id, an: s.published_at, gun };
    }
  }
  if (son === null || son.gun < baslangic) {
    return { durum: "var", deger: DONEM_SONUCU_YOK };
  }
  return {
    durum: "var",
    deger: sprintAdlari.get(son.sprintId) ?? `Sprint ${son.sprintId}`,
  };
}
